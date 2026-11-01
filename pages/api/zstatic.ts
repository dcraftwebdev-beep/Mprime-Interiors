import type { NextApiRequest, NextApiResponse } from 'next';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

// next start serves files from /public uncompressed. Scripts, styles, wasm, json and svg compress 4x to 10x, so
// those paths are rewritten here (see next.config.mjs) and sent brotli or gzip encoded. Compressed copies are
// built once per file and kept in memory.
const PUBLIC = path.join(process.cwd(), 'public');
const ROOTS: Record<string, { dir: string; cache: string }> = {
  // never changes under the same name
  symphony: { dir: path.join(PUBLIC, 'symphony-of-spaces', 'wp-content'), cache: 'public, max-age=31536000, immutable' },
  // shared scripts and styles keep their names when edited, so they are checked on every load (a cheap 304 when unchanged)
  assets: { dir: path.join(PUBLIC, 'assets'), cache: 'no-cache' },
};
const TYPES: Record<string, string> = {
  '.js': 'application/javascript; charset=UTF-8',
  '.css': 'text/css; charset=UTF-8',
  '.json': 'application/json; charset=UTF-8',
  '.svg': 'image/svg+xml',
  '.wasm': 'application/wasm',
};
const cache = new Map<string, { mtime: number; br: Buffer; gzip: Buffer }>();

export const config = { api: { responseLimit: false } };

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  const root = ROOTS[String(req.query.r || '')];
  const rel = String(req.query.p || '');
  if (!root) {
    res.status(404).end();
    return;
  }
  const file = path.normalize(path.join(root.dir, rel));
  const type = TYPES[path.extname(file)];
  if (!type || !file.startsWith(root.dir + path.sep) || !fs.existsSync(file)) {
    res.status(404).end();
    return;
  }
  const mtime = fs.statSync(file).mtimeMs;
  let hit = cache.get(file);
  if (!hit || hit.mtime !== mtime) {
    const raw = fs.readFileSync(file);
    hit = {
      mtime,
      br: zlib.brotliCompressSync(raw, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 9 } }),
      gzip: zlib.gzipSync(raw, { level: 9 }),
    };
    cache.set(file, hit);
  }
  const etag = `W/"${hit.br.length}-${Math.round(mtime)}"`;
  res.setHeader('ETag', etag);
  res.setHeader('Cache-Control', process.env.NODE_ENV === 'production' ? root.cache : 'no-cache');
  if (req.headers['if-none-match'] === etag) {
    res.status(304).end();
    return;
  }
  const accept = String(req.headers['accept-encoding'] || '');
  res.setHeader('Content-Type', type);
  res.setHeader('Vary', 'Accept-Encoding');
  let body: Buffer;
  if (/\bbr\b/.test(accept)) {
    res.setHeader('Content-Encoding', 'br');
    body = hit.br;
  } else if (/\bgzip\b/.test(accept)) {
    res.setHeader('Content-Encoding', 'gzip');
    body = hit.gzip;
  } else {
    body = fs.readFileSync(file);
  }
  res.setHeader('Content-Length', body.length);
  res.status(200).end(body);
}
