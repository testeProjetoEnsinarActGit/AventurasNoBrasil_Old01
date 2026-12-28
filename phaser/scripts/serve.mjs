// Servidor estático sem dependências. Raiz fixa em phaser/.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const PORT = Number(process.env.PORT) || 4173;
const HOST = process.env.HOST || '127.0.0.1';
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.md': 'text/plain; charset=utf-8'
};

const reply = (res, code, type, body) => {
  res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(body);
};

createServer(async (req, res) => {
  let path;
  try {
    path = decodeURIComponent(req.url.split('?')[0]);
  } catch {
    return reply(res, 400, 'text/plain', 'bad request');
  }
  const parts = path.split(/[\\/]+/).filter(Boolean);
  if (parts.some((p) => p.startsWith('.'))) return reply(res, 403, 'text/plain', 'forbidden');
  const file = resolve(ROOT, parts.join('/') || 'index.html');
  if (!file.startsWith(ROOT + sep)) return reply(res, 403, 'text/plain', 'forbidden');
  try {
    const body = await readFile(file);
    reply(res, 200, MIME[extname(file)] ?? 'application/octet-stream', body);
  } catch {
    reply(res, 404, 'text/plain', 'not found');
  }
}).listen(PORT, HOST, () => console.log(`http://${HOST}:${PORT}/`));
