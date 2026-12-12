/* Server di prova in locale: pagine di public/ + funzione api vera su un Firestore finto in memoria.
   Avvio: node -r ./test/finto-firebase.js test/banco.js  (porta 8899) */
process.env.SETUP_KEY = 'chiave-prova'; process.env.URL = 'http://localhost:8899';
const http = require('http'), fs = require('fs'), path = require('path');
const api = require('../netlify/functions/api.js');
const PUB = path.join(__dirname, '..', 'public');
const RED = { '/glossario': '/glossario.html', '/consenso': '/consenso.html', '/quiz': '/quiz.html', '/allena': '/allena.html', '/caccia': '/caccia.html', '/': '/index.html' };
const TIPI = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
http.createServer(async (q, r) => {
  const u = new URL(q.url, 'http://x'); let p = u.pathname;
  let body = ''; for await (const c of q) body += c;
  if (p === '/api' || p === '/.netlify/functions/api') {
    const out = await api.handler({ httpMethod: q.method, body, headers: q.headers });
    r.writeHead(out.statusCode, Object.assign({ 'Content-Type': 'application/json' }, out.headers || {})); return r.end(out.body);
  }
  if (p === '/wiki' || p.startsWith('/wiki/')) {
    const out = await require('../netlify/functions/wiki.js').handler({ httpMethod: q.method, path: p, headers: q.headers, queryStringParameters: Object.fromEntries(u.searchParams) });
    r.writeHead(out.statusCode, out.headers || {}); return r.end(out.isBase64Encoded ? Buffer.from(out.body, 'base64') : out.body);
  }
  if (p === '/__store') { const o = {}; global.__DB_FINTO.forEach((m, c) => { o[c] = Object.fromEntries(m); }); r.writeHead(200, { 'Content-Type': 'application/json' }); return r.end(JSON.stringify(o)); }
  if (p === '/__patch') { const b = JSON.parse(body); const m = global.__DB_FINTO.get(b.col) || new Map(); global.__DB_FINTO.set(b.col, m); m.set(b.id, Object.assign({}, m.get(b.id) || {}, b.mod)); r.writeHead(200); return r.end('{}'); }
  if (p.startsWith('/r/')) p = '/riservata.html';
  p = RED[p] || p;
  const f = path.join(PUB, path.normalize(p).replace(/^(\.\.[/\\])+/, ''));
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end('404'); } r.writeHead(200, { 'Content-Type': TIPI[path.extname(f)] || 'application/octet-stream' }); r.end(d); });
}).listen(8899, () => console.log('banco pronto su 8899'));
