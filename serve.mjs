// may chu thu cuc bo: node serve.mjs  -> http://localhost:8765/
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, extname, normalize, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), 'docs');
const T = { '.html': 'text/html; charset=utf-8', '.json': 'application/json', '.enc': 'application/octet-stream', '.png': 'image/png' };
createServer(async (q, s) => {
  let p = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  const f = normalize(join(ROOT, p));
  if (!f.startsWith(ROOT)) { s.writeHead(403).end(); return; }
  try { const b = await readFile(f); s.writeHead(200, { 'content-type': T[extname(f)] || 'application/octet-stream' }).end(b); }
  catch { s.writeHead(404).end('404'); }
}).listen(8765, '127.0.0.1', () => console.log('http://localhost:8765/'));
