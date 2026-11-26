import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import settings from './e2e-settings.json' with { type: 'json' };

const root = fileURLToPath(new URL('../dist', import.meta.url));
const port = Number(process.env.PORT ?? settings.ports.static);

const mime = new Map([
  ['.html', 'text/html; charset=utf-8'],
  ['.css', 'text/css'],
  ['.js', 'text/javascript'],
  ['.mjs', 'text/javascript'],
  ['.json', 'application/json'],
  ['.csv', 'text/csv; charset=utf-8'],
  ['.png', 'image/png'],
  ['.svg', 'image/svg+xml'],
  ['.ico', 'image/x-icon'],
  ['.txt', 'text/plain; charset=utf-8'],
  ['.woff2', 'font/woff2'],
]);

createServer(async (req, res) => {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname);
  } catch {
    res.writeHead(400, { 'content-type': 'text/plain' });
    res.end('bad request');
    return;
  }
  const withIndex = pathname.endsWith('/') ? `${pathname}index.html` : pathname;
  const candidates = [withIndex, `${pathname}/index.html`, `${pathname}.html`];
  for (const candidate of candidates) {
    const filePath = normalize(join(root, candidate));
    if (!filePath.startsWith(normalize(root))) break;
    try {
      const body = await readFile(filePath);
      res.writeHead(200, {
        'content-type': mime.get(extname(filePath)) ?? 'application/octet-stream',
        'cache-control': 'no-store',
      });
      res.end(body);
      return;
    } catch {
      continue;
    }
  }
  res.writeHead(404, { 'content-type': 'text/plain' });
  res.end('not found');
}).listen(port, '127.0.0.1');
