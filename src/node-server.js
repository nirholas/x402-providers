// Self-host on any Node 20+ box (VM, container, Raspberry Pi): the same Worker, served
// by node:http with the static site from ./public. No Cloudflare account needed.
// The catalog is swept live and memoized in process (LIVE_MAX_ITEMS per source).

import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import worker from './worker.js';

const PUBLIC = resolve(fileURLToPath(new URL('../public', import.meta.url)));
const TYPES = {
	'.html': 'text/html; charset=utf-8',
	'.js': 'text/javascript; charset=utf-8',
	'.css': 'text/css; charset=utf-8',
	'.json': 'application/json; charset=utf-8',
	'.txt': 'text/plain; charset=utf-8',
	'.md': 'text/markdown; charset=utf-8',
	'.xml': 'application/xml; charset=utf-8',
	'.svg': 'image/svg+xml',
	'.png': 'image/png',
	'.ico': 'image/x-icon',
	'.webmanifest': 'application/manifest+json',
};

async function asset(request) {
	const url = new URL(request.url);
	let rel = decodeURIComponent(url.pathname);
	if (rel.endsWith('/')) rel += 'index.html';
	const file = normalize(join(PUBLIC, rel));
	if (!file.startsWith(PUBLIC)) return new Response('Not found', { status: 404 });
	for (const candidate of [file, `${file}.html`, join(file, 'index.html')]) {
		try {
			if ((await stat(candidate)).isFile()) {
				return new Response(await readFile(candidate), { headers: { 'content-type': TYPES[extname(candidate)] || 'application/octet-stream', 'cache-control': 'public, max-age=300' } });
			}
		} catch {
			/* next candidate */
		}
	}
	try {
		return new Response(await readFile(join(PUBLIC, '404.html')), { status: 404, headers: { 'content-type': TYPES['.html'] } });
	} catch {
		return new Response('Not found', { status: 404, headers: { 'content-type': 'text/plain' } });
	}
}

export function startServer({ port = Number(process.env.PORT) || 8787, host = process.env.HOST || '0.0.0.0', env = process.env } = {}) {
	const workerEnv = { ...env, ASSETS: { fetch: asset } };
	const srv = http.createServer(async (req, res) => {
		try {
			const chunks = [];
			for await (const c of req) chunks.push(c);
			const body = chunks.length ? Buffer.concat(chunks) : undefined;
			const proto = req.headers['x-forwarded-proto'] || 'http';
			const request = new Request(`${proto}://${req.headers.host || `localhost:${port}`}${req.url}`, {
				method: req.method,
				headers: Object.entries(req.headers).flatMap(([k, v]) => (Array.isArray(v) ? v.map((x) => [k, x]) : [[k, String(v)]])),
				body: req.method === 'GET' || req.method === 'HEAD' ? undefined : body,
			});
			const response = await worker.fetch(request, workerEnv, { waitUntil: () => {}, passThroughOnException: () => {} });
			res.writeHead(response.status, Object.fromEntries(response.headers));
			res.end(req.method === 'HEAD' ? undefined : Buffer.from(await response.arrayBuffer()));
		} catch (e) {
			res.writeHead(500, { 'content-type': 'application/json' });
			res.end(JSON.stringify({ error: 'Internal error', message: String(e?.message || e) }));
		}
	});
	return new Promise((ok) => srv.listen(port, host, () => ok(srv)));
}
