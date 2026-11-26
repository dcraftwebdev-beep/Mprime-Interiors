// Make the web copies of a 360 picture for the Welcome page (public/welcome/pano/).
//   node scripts/pano-web.mjs <source.jpg> <name>
// writes <name>.jpg (4096 px wide) and <name>-2k.jpg (2048 px, shown while the big one loads)
import sharp from 'sharp';
import path from 'node:path';

const [src, name] = process.argv.slice(2);
if (!src || !name) { console.error('usage: node scripts/pano-web.mjs <source.jpg> <name>'); process.exit(1); }
const out = path.join('public', 'welcome', 'pano');
const meta = await sharp(src).metadata();
if (Math.abs(meta.width / meta.height - 2) > 0.01) console.warn(`warning: ${src} is ${meta.width}x${meta.height}, a 360 picture should be 2:1`);
for (const [w, suffix, q] of [[4096, '', 84], [2048, '-2k', 78]]) {
  const file = path.join(out, `${name}${suffix}.jpg`);
  await sharp(src).resize(Math.min(w, meta.width), Math.min(w, meta.width) / 2).jpeg({ quality: q, mozjpeg: true, progressive: true }).toFile(file);
  console.log('wrote', file);
}
