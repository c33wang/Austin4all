// Austin4all: community help for Central Texas, in your language.
// No npm dependencies. Run: node server.js  (Node 18+)
//
// Tavily: TAVILY_API_KEY if set, otherwise the signed-in `tvly` CLI.
// Claude: ANTHROPIC_API_KEY turns on AI. Without it the app runs on the
// verified directory and rule-based triage.

import http from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './lib/handlers.js';
import { createClaude, Budget, MODELS, LIMITS } from './lib/claude.js';
import * as tavily from './lib/tavily.js';
import { createRateLimiter, visitorKey } from './lib/ratelimit.js';
import { KITS, TEMPLATES, FIELDS } from './data/kits.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const load = async (f) => JSON.parse(await readFile(path.join(ROOT, 'data', f), 'utf8'));

const registry = await load('registry.json');
const scenarios = await load('scenarios.json');
const claude = createClaude({ budget: new Budget({ path: path.join(ROOT, 'data/usage.json') }) });
const app = createApp({ registry, claude, tavily, scenarios, liveCachePath: path.join(ROOT, 'data/live-cache.json') });

const SNAP_PATH = path.join(ROOT, 'data/snapshots.json');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };

const allow = createRateLimiter({ max: Number(process.env.RATE_LIMIT_MAX || 20), windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS || 10 * 60 * 1000) });

async function body(req) {
  let raw = '';
  for await (const chunk of req) { raw += chunk; if (raw.length > 20000) throw new Error('too large'); }
  return JSON.parse(raw || '{}');
}

async function handler(req, res) {
  try {
    const url = new URL(req.url, 'http://localhost');
    if (req.method === 'POST' && ['/api/report', '/api/live', '/api/draft'].includes(url.pathname) && !allow(visitorKey(req))) {
      return send(res, 429, { error: 'Too many requests. Please wait a few minutes. For help any time, call 2-1-1. In an emergency, call 911.' });
    }
    if (req.method === 'POST' && url.pathname === '/api/report') return send(res, 200, await app.report(await body(req)));
    if (req.method === 'POST' && url.pathname === '/api/live') return send(res, 200, await app.live(await body(req)));
    if (req.method === 'POST' && url.pathname === '/api/draft') return send(res, 200, await app.draft(await body(req)));
    if (req.method === 'POST' && url.pathname === '/api/freshness') {
      let store = {};
      try { store = JSON.parse(await readFile(SNAP_PATH, 'utf8')); } catch {}
      const result = await app.freshness(store);
      await writeFile(SNAP_PATH, JSON.stringify(result.store, null, 1));
      return send(res, 200, { checkedAt: result.checkedAt, checks: result.checks });
    }
    if (url.pathname === '/api/directory') return send(res, 200, app.directory(url.searchParams.get('lang') || 'en'));
    if (url.pathname === '/api/kits') return send(res, 200, { kits: KITS, templates: TEMPLATES, fields: FIELDS });
    if (url.pathname === '/api/scenarios') return send(res, 200, app.scenarios());
    if (url.pathname === '/api/status') return send(res, 200, { ai: claude.enabled, models: claude.enabled ? MODELS : null, tavily: process.env.TAVILY_API_KEY ? 'api' : 'cli', budget: claude.budget.canSpend() });

    const file = url.pathname === '/' ? 'index.html' : url.pathname.replace(/^\/+/, '');
    const full = path.join(ROOT, 'public', path.normalize(file));
    if (!full.startsWith(path.join(ROOT, 'public'))) return send(res, 403, { error: 'forbidden' });
    const data = await readFile(full);
    res.writeHead(200, { 'Content-Type': MIME[path.extname(full)] || 'application/octet-stream' });
    res.end(data);
  } catch (e) {
    if (e.code === 'ENOENT') return send(res, 404, { error: 'not found' });
    console.error(e.message);
    send(res, 500, { error: 'Something went wrong. For help any time, call 2-1-1. In an emergency, call 911.' });
  }
}

export default handler;

function send(res, code, obj) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(obj));
}

// Vercel uses the default export as the function. Run as a normal server with: node server.js
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  http.createServer(handler).listen(PORT, () => {
    console.log(`Austin4all running at http://localhost:${PORT}`);
    console.log(claude.enabled ? `Claude: on (fast ${MODELS.fast}, strong ${MODELS.strong}; daily ${LIMITS.dailyTokens} tokens, monthly ${LIMITS.monthlyTokens})` : 'Claude: off (set ANTHROPIC_API_KEY to enable). Using the verified directory.');
    console.log(`Tavily: ${process.env.TAVILY_API_KEY ? 'API key' : 'tvly CLI'}`);
  });
}
