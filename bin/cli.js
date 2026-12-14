#!/usr/bin/env node
// One binary, four jobs:
//   (no args) | mcp           MCP server over stdio (what `npx -y <pkg>` runs in an MCP client)
//   <tool> [--arg value ...]  call one tool and print JSON (run `tools` to list them)
//   snapshot [--out f] [--max-items N] [--kv]   sweep facilitators into a snapshot file / Cloudflare KV
//   serve [--port 8787]       website + REST + MCP over HTTP on Node, no Cloudflare needed

import { readFileSync, writeFileSync } from 'node:fs';
import server from '../src/server.js';
import { buildSnapshot, facilitatorsFromEnv } from '../src/core/catalog.js';
import { KV_KEY, primeSnapshot } from '../src/core/source.js';

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const [cmd, ...rest] = process.argv.slice(2);

function flags(argv) {
	const out = {};
	for (let i = 0; i < argv.length; i++) {
		const a = argv[i];
		if (!a.startsWith('--')) continue;
		const [k, inline] = a.slice(2).split('=', 2);
		const v = inline ?? (argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : 'true');
		out[k.replace(/-/g, '_')] = v;
	}
	return out;
}

// An offline snapshot (tests, air-gapped use, or a cron-built file) beats a live sweep.
if (process.env.X402_CATALOG_FILE) primeSnapshot(JSON.parse(readFileSync(process.env.X402_CATALOG_FILE, 'utf8')));
process.env.LIVE_MAX_ITEMS ||= cmd === 'serve' ? '1000' : '500';

function help() {
	const tools = server.tools.map((t) => `  ${t.name.padEnd(20)} ${t.title}`).join('\n');
	console.log(`${pkg.name} ${pkg.version}: ${pkg.description}

Usage:
  npx -y ${pkg.name}                       MCP server over stdio (add this to any MCP client)
  npx -y ${pkg.name} <tool> [--arg value]  call a tool, print JSON
  npx -y ${pkg.name} snapshot --out catalog.json [--max-items 1000] [--kv]
  npx -y ${pkg.name} serve [--port 8787]   website + REST API + MCP over HTTP

Tools:
${tools}

Environment:
  X402_FACILITATORS    comma-separated facilitator base URLs (default: PayAI, Coinbase CDP)
  X402_CATALOG_FILE    read the catalog from a snapshot file instead of sweeping live
  CATALOG_URL          read the catalog from a snapshot URL (e.g. a deployment's /api/catalog.json)
  LIVE_MAX_ITEMS       listings per facilitator per type on a live sweep (default 500; serve 1000)
  snapshot --kv needs CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID, CATALOG_KV_ID

Docs: ${pkg.homepage}`);
}

function coerce(tool, args) {
	const props = tool.inputSchema?.properties || {};
	const out = {};
	for (const [k, v] of Object.entries(args)) {
		const t = props[k]?.type;
		if (t === 'integer' || t === 'number') out[k] = Number(v);
		else if (t === 'array') out[k] = String(v).split(',').map((s) => s.trim()).filter(Boolean);
		else if (t === 'boolean') out[k] = v === 'true';
		else out[k] = v;
	}
	return out;
}

async function snapshot(f) {
	const s = await buildSnapshot({ facilitators: facilitatorsFromEnv(process.env), maxItems: Number(f.max_items) || 1000 });
	const body = JSON.stringify(s);
	for (const src of s.sources) console.error(`${src.ok ? 'ok ' : 'ERR'} ${src.facilitator} ${src.type}: ${src.count}${src.total != null ? ` of ${src.total}` : ''}`);
	console.error(`${s.count} listings, ${(body.length / 1e6).toFixed(1)} MB`);
	if (s.sources.every((x) => !x.ok)) {
		console.error('every facilitator failed; not writing');
		process.exit(1);
	}
	if (f.out) writeFileSync(f.out, body);
	if (f.kv) {
		const { CLOUDFLARE_API_TOKEN: token, CLOUDFLARE_ACCOUNT_ID: account, CATALOG_KV_ID: ns } = process.env;
		if (!token || !account || !ns) throw new Error('--kv needs CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID and CATALOG_KV_ID');
		const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}/storage/kv/namespaces/${ns}/values/${encodeURIComponent(KV_KEY)}`, {
			method: 'PUT',
			headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
			body,
		});
		if (!r.ok) throw new Error(`KV write failed: ${r.status} ${await r.text()}`);
		console.error(`wrote ${KV_KEY} to KV namespace ${ns}`);
	}
	if (!f.out && !f.kv) process.stdout.write(body);
}

async function main() {
	if (!cmd || cmd === 'mcp' || cmd === 'stdio') {
		const { serveStdio } = await import('@nirholas/agent-api-kit/stdio');
		return serveStdio(server);
	}
	if (cmd === '--version' || cmd === '-v' || cmd === 'version') return console.log(pkg.version);
	if (cmd === '--help' || cmd === '-h' || cmd === 'help') return help();
	if (cmd === 'tools') return console.log(JSON.stringify(server.tools.map(({ name, title, description, inputSchema }) => ({ name, title, description, inputSchema })), null, 2));
	if (cmd === 'snapshot') return snapshot(flags(rest));
	if (cmd === 'serve') {
		const { startServer } = await import('../src/node-server.js');
		const f = flags(rest);
		const srv = await startServer({ port: Number(f.port) || undefined });
		const { port } = srv.address();
		return console.error(`${pkg.name} listening on http://localhost:${port}  (site /, MCP /mcp, REST /api/bazaar/*, OpenAPI /openapi.json)`);
	}
	const tool = server.tools.find((t) => t.name === cmd || t.name === cmd.replace(/-/g, '_'));
	if (!tool) {
		console.error(`Unknown command "${cmd}".\n`);
		help();
		process.exit(2);
	}
	const { validate, withDefaults } = await import('@nirholas/agent-api-kit');
	const args = withDefaults(tool.inputSchema, coerce(tool, flags(rest)));
	const err = validate(tool.inputSchema, args);
	if (err) {
		console.error(`Invalid arguments for ${tool.name}: ${err}`);
		process.exit(2);
	}
	const result = await tool.handler(args, { env: process.env, auth: { type: 'local' }, local: true });
	console.log(JSON.stringify(result, null, 2));
}

main().catch((e) => {
	console.error(e?.message || e);
	process.exit(1);
});
