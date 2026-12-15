// Packs the Riviera room model for the web: public/assets/models/home/riviera.bin -> riviera.v10.pack
//
// Lossless. The room's triangle indices are stored as the step from the previous index (almost always 1, so they
// compress to almost nothing), then the whole file is gzipped. 22.5 MB becomes about 6.9 MB.
// The site (public/assets/scripts/home-decor.js) unzips it with the browser's own DecompressionStream and adds the
// steps back up; browsers without DecompressionStream still load riviera.bin, so keep that file too.
//
// Run after any change to riviera.bin:  node scripts/pack-riviera.mjs
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'assets', 'models', 'home');
const src = fs.readFileSync(path.join(dir, 'riviera.bin'));
const buf = new Uint8Array(src); // a copy we may change
const n = new DataView(buf.buffer).getUint32(0, true);
const head = JSON.parse(new TextDecoder().decode(buf.subarray(4, 4 + n)));
const base = 4 + n;

for (const g of head.geoms) {
  const IA = g.indexType === 5125 ? Uint32Array : g.indexType === 5123 ? Uint16Array : Uint8Array;
  const at = buf.byteOffset + base + g.index;
  if (at % IA.BYTES_PER_ELEMENT) throw new Error('unaligned index array');
  const ix = new IA(buf.buffer, at, g.indexCount);
  // from the end back, so each step uses the original previous value; wraps round in the array's own width
  for (let i = ix.length - 1; i > 0; i--) ix[i] = ix[i] - ix[i - 1];
}

// the header is left exactly as it is: a .pack file always holds its indices as steps
const out = zlib.gzipSync(buf, { level: 9 });
fs.writeFileSync(path.join(dir, 'riviera.v10.pack'), out);
console.log(`riviera.v10.pack: ${(src.length / 1e6).toFixed(2)} MB -> ${(out.length / 1e6).toFixed(2)} MB`);
