// Turn the Welcome page's photo rooms into 360 degree (equirectangular) panoramas, so they can be turned all the way
// round, auto-rotate and swirl in like a true 360 picture.
//
//   node scripts/photo-to-360.mjs
//
// For every room in public/welcome/scenes.json with "type": "photo", this reads its picture and writes
// public/welcome/pano/<id>-360.jpg (4096 x 2048), then rewrites that room in scenes.json as a 360 room (its points
// moved onto the panorama, the photo kept as "photo").
//
// How: the photo and its mirror image alternate four times round the circle (photo, mirror, photo, mirror), each
// re-projected with the photo's own perspective into a 90 degree slice (the photo's ~100 degrees, a touch compressed).
// Each edge meets its own mirror, so there are no seams. Above and below the photo, its edges blur softly into a plain
// ceiling colour and floor colour (the averages of its top and bottom).
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = 'public/welcome';
const CFG = path.join(ROOT, 'scenes.json');
const W = 4096, H = 2048;
const SLICE = 90;                         // degrees of the circle each copy covers
const DEG = Math.PI / 180;

const cfg = JSON.parse(fs.readFileSync(CFG, 'utf8'));

for (const sc of cfg.scenes) {
  if (sc.type !== 'photo') continue;
  const src = path.join(ROOT, sc.image);
  const fov = sc.fov || 100;
  const { data: px, info } = await sharp(src).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const pw = info.width, ph = info.height;
  // a heavily blurred copy of the photo: what its edges are stretched from, so the ceiling and floor are smooth
  const pxB = await sharp(src).removeAlpha().blur(48).raw().toBuffer();
  const rowMean = (buf, y) => { const m = [0, 0, 0]; for (let x = 0; x < pw; x++) for (let c = 0; c < 3; c++) m[c] += buf[(y * pw + x) * 3 + c]; return m.map((q) => q / pw); };
  const ceiling = rowMean(pxB, 2), floor = rowMean(pxB, ph - 3);
  const tanH = Math.tan((fov / 2) * DEG), tanV = tanH * ph / pw;
  const scale = SLICE / fov;               // photo angle -> panorama angle
  const band = Math.atan(tanV) * scale / DEG;   // how far up and down the photo itself reaches, in degrees

  const out = Buffer.alloc(W * H * 3);
  const tmp = [0, 0, 0], tmpB = [0, 0, 0];
  const sample = (u, v, o, buf = px, dst = out) => {             // bilinear, clamped to the photo
    const x = Math.min(pw - 1.001, Math.max(0, u * pw - 0.5)), y = Math.min(ph - 1.001, Math.max(0, v * ph - 0.5));
    const x0 = x | 0, y0 = y | 0, fx = x - x0, fy = y - y0;
    for (let c = 0; c < 3; c++) {
      const a = buf[(y0 * pw + x0) * 3 + c], b = buf[(y0 * pw + x0 + 1) * 3 + c];
      const d = buf[((y0 + 1) * pw + x0) * 3 + c], e = buf[((y0 + 1) * pw + x0 + 1) * 3 + c];
      dst[o + c] = (a * (1 - fx) + b * fx) * (1 - fy) + (d * (1 - fx) + e * fx) * fy;
    }
  };
  for (let j = 0; j < H; j++) {
    const lat = (0.5 - (j + 0.5) / H) * 180;
    for (let i = 0; i < W; i++) {
      const lon = ((i + 0.5) / W - 0.5) * 360;               // -180..180, 0 at the centre of the picture
      const k = Math.floor((lon + 180) / SLICE);              // which copy
      const centre = -180 + SLICE * (k + 0.5);
      let a = (lon - centre) / scale;                         // angle within the photo
      if (k % 2 === 1) a = -a;                                 // every other copy is the mirror image
      const b = Math.max(-89, Math.min(89, lat / scale));
      const x = Math.tan(a * DEG), y = Math.tan(b * DEG) / Math.cos(a * DEG);
      const u = 0.5 + x / (2 * tanH), v = 0.5 - y / (2 * tanV);
      const o = (j * W + i) * 3;
      const d = Math.max(-v, v - 1);                               // < 0 inside the photo, > 0 beyond its top or bottom
      const w = Math.min(1, Math.max(0, (d + 0.035) / 0.09));     // the sharp photo fades into its blurred edge
      sample(u, v, 0, px, tmp); sample(u, v, 0, pxB, tmpB);
      const q = Math.min(1, Math.max(0, (Math.abs(lat) - band) / 16)), t = q * q * (3 - 2 * q);   // then, within 16 degrees, into a plain ceiling / floor
      const pole = lat > 0 ? ceiling : floor;
      for (let c = 0; c < 3; c++) { const m = tmp[c] * (1 - w) + tmpB[c] * w; out[o + c] = m * (1 - t) + pole[c] * t; }
    }
  }
  const name = sc.id + '-360.jpg';
  await sharp(out, { raw: { width: W, height: H, channels: 3 } }).jpeg({ quality: 86, mozjpeg: true, progressive: true }).toFile(path.join(ROOT, 'pano', name));
  await sharp(out, { raw: { width: W, height: H, channels: 3 } }).resize(2048, 1024).jpeg({ quality: 80, mozjpeg: true }).toFile(path.join(ROOT, 'pano', sc.id + '-360-2k.jpg'));

  // the points: from the photo (u, v) to the panorama, on the copy the room opens at (centred on +45 degrees)
  const openCentre = -180 + SLICE * 2.5;   // copy 2: the photo the right way round
  const toPano = (pu, pv) => {
    const x = (pu - 0.5) * 2 * tanH, y = (0.5 - pv) * 2 * tanV;
    const a = Math.atan(x), b = Math.atan(y * Math.cos(a));
    const lon = openCentre + (a / DEG) * scale, lat = (b / DEG) * scale;
    return { u: +(0.5 + lon / 360).toFixed(5), v: +(0.5 - lat / 180).toFixed(5) };
  };
  sc.hotspots = sc.hotspots.map((h) => (h.photo ? h : { ...toPano(h.u, h.v), product: h.product, ...(h.goto ? { goto: h.goto } : {}), photo: { u: h.u, v: h.v } }));
  sc.photo = sc.image;
  sc.image = 'pano/' + name;
  sc.preview = 'pano/' + sc.id + '-360-2k.jpg';
  sc.band = +band.toFixed(1);                // the view stays mostly within the photo's own height
  sc.start = { yaw: openCentre, pitch: 0 };
  delete sc.type; delete sc.fov;
  console.log(sc.id, '->', sc.image, 'band +/-', sc.band, 'deg');
}
fs.writeFileSync(CFG, JSON.stringify(cfg, null, 2) + '\n');
console.log('scenes.json updated');
