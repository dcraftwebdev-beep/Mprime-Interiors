// Design-only build: any asset the world page references that is not present in ./public is replaced
// by a generated placeholder (flat colour, same pixel size), so the layout and behaviour stay identical.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
};

/** pixel(x, y) -> [r, g, b, a] */
export function pngBuffer(w, h, pixel) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0;
    for (let x = 0; x < w; x++) {
      const [r, g, b, a] = pixel(x, y);
      raw.set([r, g, b, a], y * (w * 4 + 1) + 1 + x * 4);
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

const hex = (c) => {
  const m = /^#?([0-9a-f]{6})$/i.exec(c || '');
  if (!m) return [214, 214, 214];
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

function write(root, rel, buf) {
  const f = path.join(root, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, buf);
}

function cursorPng(kind) {
  const S = 64, c = (S - 1) / 2;
  const r = kind === 'pointer' ? 7 : kind === 'grab' ? 22 : 16;
  return pngBuffer(S, S, (x, y) => {
    const d = Math.hypot(x - c, y - c);
    const ring = kind === 'pointer' ? d <= r : Math.abs(d - r) <= 2.5;
    return ring ? [255, 255, 255, 235] : [0, 0, 0, 0];
  });
}

/** Rewrites the `worldData = [...]` script: missing files become generated PNG placeholders. */
export function patchWorldData(code, publicDir) {
  const start = code.indexOf('[', code.indexOf('worldData'));
  const end = code.lastIndexOf(']');
  const items = JSON.parse(code.slice(start, end + 1));
  let replaced = 0;
  items.forEach((item, i) => {
    const onDisk = item.file && fs.existsSync(path.join(publicDir, item.file.replace(/^\//, '')));
    if (onDisk) return;
    const [w, h] = item.image_size?.length === 2 ? item.image_size : [410, 512];
    const [r, g, b] = hex(item.color).map((v) => (item.color?.toLowerCase() === '#ffffff' ? 222 : v));
    const png = pngBuffer(w, h, (x, y) => {
      const edge = x < 2 || y < 2 || x >= w - 2 || y >= h - 2;
      const k = edge ? 0.88 : 1;
      return [Math.round(r * k), Math.round(g * k), Math.round(b * k), 255];
    });
    const rel = `placeholders/world/item-${String(i + 1).padStart(2, '0')}.png`;
    write(publicDir, rel, png);
    item.file = '/' + rel;
    item.type = 'image';
    replaced++;
  });
  for (const kind of ['pointer', 'grab', 'grabbing']) {
    write(publicDir, `assets/images/world/${kind}.png`, cursorPng(kind));
  }
  console.log(`world: ${replaced}/${items.length} items replaced with placeholders`);
  return code.slice(0, start) + JSON.stringify(items) + code.slice(end + 1);
}
