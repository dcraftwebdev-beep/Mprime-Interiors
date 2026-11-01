// Generates the eight typographic cards used by the Process page (public/dummy/process-1..8.jpg, 1024x538).
// Run: node scripts/process-art.mjs
import sharp from 'sharp';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { STEPS } from '../content/process.mjs';

const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'dummy');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

for (const [i, st] of STEPS.entries()) {
  const n = String(i + 1).padStart(2, '0');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="538" viewBox="0 0 1024 538">
  <rect width="1024" height="538" fill="${st.artBg}"/>
  <text x="56" y="330" font-family="Helvetica, Arial, sans-serif" font-size="330" font-weight="300" letter-spacing="-14" fill="${st.ink}" opacity="0.12">${n}</text>
  <circle cx="900" cy="130" r="${52 + (i % 4) * 8}" fill="none" stroke="${st.ink}" stroke-width="1.5" opacity="0.5"/>
  <line x1="56" y1="404" x2="968" y2="404" stroke="${st.ink}" stroke-width="1" opacity="0.35"/>
  <text x="56" y="460" font-family="Georgia, 'Times New Roman', serif" font-size="46" fill="${st.ink}">${esc(st.title)}</text>
  <text x="56" y="496" font-family="Helvetica, Arial, sans-serif" font-size="20" letter-spacing="3" fill="${st.ink}" opacity="0.7">${esc(st.phase.toUpperCase())}  ·  ${esc(st.when.toUpperCase())}</text>
  <text x="968" y="56" text-anchor="end" font-family="Helvetica, Arial, sans-serif" font-size="20" letter-spacing="3" fill="${st.ink}" opacity="0.7">STEP ${n} / 08</text>
</svg>`;
  await sharp(Buffer.from(svg)).jpeg({ quality: 88 }).toFile(path.join(OUT, `process-${i + 1}.jpg`));
}
console.log('wrote', STEPS.length, 'cards');
