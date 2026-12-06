/* Check Before You Ape — tiny static server + CoinGecko proxy (Node, no deps).
 * Run:  node server.js            (public API, no key — onchain endpoints will 401)
 *       COINGECKO_API_KEY=... COINGECKO_API_TYPE=demo node server.js
 *       COINGECKO_API_KEY=... COINGECKO_API_TYPE=pro  node server.js
 * The key stays on the server: the browser calls /api/coingecko/... and this
 * server forwards it with the right header. Never print the key.
 * Serves http://localhost:8080
 */
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 8080;
const API_KEY = process.env.COINGECKO_API_KEY || '';
const API_TYPE = (process.env.COINGECKO_API_TYPE || 'demo').toLowerCase();
const CG_BASE = API_TYPE === 'pro' ? 'https://pro-api.coingecko.com/api/v3' : 'https://api.coingecko.com/api/v3';
const CG_HEADER = API_TYPE === 'pro' ? 'x-cg-pro-api-key' : 'x-cg-demo-api-key';

const MIME = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json' };

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');

  if (url.pathname === '/api/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, coingeckoKey: Boolean(API_KEY), apiType: API_TYPE }));
    return;
  }

  if (url.pathname.startsWith('/api/coingecko')) {
    const target = CG_BASE + url.pathname.replace('/api/coingecko', '') + url.search;
    const headers = { Accept: 'application/json' };
    if (API_KEY) headers[CG_HEADER] = API_KEY;
    fetch(target, { headers, signal: AbortSignal.timeout(15000) })
      .then(async (r) => {
        const body = await r.text();
        res.writeHead(r.status, { 'Content-Type': 'application/json' });
        res.end(body);
      })
      .catch(() => { res.writeHead(502, { 'Content-Type': 'application/json' }); res.end('{"error":"upstream failed"}'); });
    return;
  }

  let file = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
  if (file.includes('..')) { res.writeHead(400); res.end('bad path'); return; }
  const full = path.join(__dirname, file);
  fs.readFile(full, (err, data) => {
    if (err) { res.writeHead(404); res.end('not found'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(full)] || 'application/octet-stream' });
    res.end(data);
  });
});

server.listen(PORT, () => {
  console.log(`Check Before You Ape on http://localhost:${PORT}`);
  console.log(`CoinGecko: ${API_KEY ? `key configured (${API_TYPE})` : 'no key — onchain endpoints will be unavailable, keyless fallback active'}`);
});
