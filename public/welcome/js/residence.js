/*
 * The Residence (public/welcome/): a 360 degree home with clickable pieces.
 *
 * Everything the visitor sees comes from ../scenes.json: the rooms, their 360 pictures, the points and the products.
 * One WebGL 2 shader draws the room straight from the equirectangular picture. Its projection can bend from a normal
 * camera (d = 0) to a "little planet" (d = 1), which is how the room swirls in after Step inside, and it can blend two
 * rooms with a zoom blur, which is how the arches walk you into the next room.
 *
 * Directions: u 0..1 across the picture (0.5 is the centre, larger is to the right), v 0..1 from the top.
 * World: forward (yaw 0) is -Z, right is +X, up is +Y. Angles are radians inside, degrees in scenes.json.
 */
import { makeButtons } from './site-button.js?v=5';
import { music } from './music.js?v=3';
const $ = (s) => document.querySelector(s);
const body = document.body;
const canvas = $('#gl');
const PI = Math.PI, TAU = PI * 2, DEG = PI / 180;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const EDIT = /[?&]edit\b/.test(location.search);
if (EDIT) body.classList.add('is-edit');

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t) => 1 - Math.pow(1 - t, 4);
const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/* ------------------------------------------------------------------ GL */
const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
if (!gl) { $('#nogl').classList.add('is-on'); throw new Error('WebGL 2 not available'); }

const VERT = `#version 300 es
in vec2 aP; out vec2 vP;
void main(){ vP = aP; gl_Position = vec4(aP, 0.0, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;
in vec2 vP; out vec4 o;
uniform sampler2D uA, uB;
uniform float uMix, uYaw, uPitch, uTanA, uTanB, uAspect, uD, uBlur, uOffB, uFade;
uniform vec2 uShift;
uniform vec2 uFlip;
uniform vec2 uPhA, uPhB;   // a photo room: (tan of half its width angle, tan of half its height angle); 0 for a 360 picture
const float PI = 3.14159265359;

vec3 rayDir(vec2 p, float tanH){
  vec2 s = vec2(p.x * uAspect, p.y) * tanH;
  float k = dot(s, s);
  float d = uD;
  float t = (d + sqrt(max(d * d - (k + 1.0) * (d * d - 1.0), 0.0))) / (k + 1.0);
  vec3 c = vec3(0.0, 0.0, d) + t * vec3(s, -1.0);
  float cp = cos(uPitch), sp = sin(uPitch);
  c = vec3(c.x, c.y * cp - c.z * sp, c.y * sp + c.z * cp);
  float cy = cos(-uYaw), sy = sin(-uYaw);
  return normalize(vec3(c.x * cy + c.z * sy, c.y, -c.x * sy + c.z * cy));
}
vec3 pano(sampler2D tex, vec3 d, float off){
  float lon = atan(d.x, -d.z) + off;
  float lat = asin(clamp(d.y, -1.0, 1.0));
  vec2 uv = vec2(fract(0.5 + lon / (2.0 * PI)), 0.5 - lat / PI);
  vec2 uv2 = vec2(fract(uv.x + 0.5), uv.y);            // the same point with the seam on the other side
  vec2 dx = dFdx(uv), dy = dFdy(uv), dx2 = dFdx(uv2), dy2 = dFdy(uv2);
  if (abs(dx.x) + abs(dy.x) > abs(dx2.x) + abs(dy2.x)) { dx = dx2; dy = dy2; }   // no mip seam line
  return textureGrad(tex, uv, dx, dy).rgb;
}
vec3 photo(sampler2D tex, vec3 d, float off, vec2 ph){
  float c = cos(off), s = sin(off);
  d = vec3(d.x * c - d.z * s, d.y, d.x * s + d.z * c);
  const vec3 paper = vec3(0.953, 0.933, 0.902);
  if (d.z > -0.001) return paper;
  vec2 q = d.xy / -d.z;
  vec2 uv = vec2(0.5 + q.x / (2.0 * ph.x), 0.5 - q.y / (2.0 * ph.y));
  if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return paper;
  return texture(tex, uv).rgb;
}
vec3 scene(sampler2D tex, vec3 d, float off, vec2 ph){ return ph.x > 0.0 ? photo(tex, d, off, ph) : pano(tex, d, off); }
vec3 view(vec2 p){
  vec3 a = uMix < 0.999 ? scene(uA, rayDir(p, uTanA), 0.0, uPhA) : vec3(0.0);
  vec3 b = uMix > 0.001 ? scene(uB, rayDir(p, uTanB), uOffB, uPhB) : vec3(0.0);
  return mix(a, b, uMix);
}
void main(){
  vec2 p = vP * uFlip - uShift;            // uShift: moves the view's centre (the welcome portal)
  vec3 col;
  if (uBlur > 0.001) {                                   // zoom blur toward the centre while walking
    col = vec3(0.0);
    for (int i = 0; i < 10; i++) col += view(p * (1.0 - float(i) * uBlur * 0.018));
    col /= 10.0;
  } else col = view(p);
  o = vec4(col * uFade, 1.0);
}`;

function shader(type, src) {
  const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
  return s;
}
const prog = gl.createProgram();
gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT));
gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
gl.bindAttribLocation(prog, 0, 'aP');
gl.linkProgram(prog);
if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
gl.useProgram(prog);
const U = {};
for (const n of ['uA', 'uB', 'uMix', 'uYaw', 'uPitch', 'uTanA', 'uTanB', 'uAspect', 'uD', 'uBlur', 'uOffB', 'uFade', 'uFlip', 'uShift', 'uPhA', 'uPhB']) U[n] = gl.getUniformLocation(prog, n);
gl.uniform1i(U.uA, 0); gl.uniform1i(U.uB, 1);
const quad = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, quad);
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
const MAX_TEX = gl.getParameter(gl.MAX_TEXTURE_SIZE);

const blank = gl.createTexture();
gl.bindTexture(gl.TEXTURE_2D, blank);
gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([14, 11, 8, 255]));

function makeTexture(bitmap) {
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bitmap);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
  return t;
}

/* ------------------------------------------------------------------ the camera */
const cam = {
  yaw: 0, pitch: 0, tan: Math.tan(37.5 * DEG), d: 0,
  tYaw: 0, tPitch: 0, tTan: Math.tan(37.5 * DEG),
  vYaw: 0, vPitch: 0,
};
const BASE_TAN = () => Math.tan((innerWidth < 860 ? 42 : 36) * DEG);  // vertical half angle
const MIN_TAN = Math.tan(14 * DEG), MAX_TAN = Math.tan(52 * DEG);
const GL = { mix: 0, tanB: 0.7, blur: 0, offB: 0, fade: 0, texA: blank, texB: blank, shift: [0, 0], phA: [0, 0], phB: [0, 0] };
let W = 1, H = 1, DPR = 1;

function resize() {
  DPR = Math.min(devicePixelRatio || 1, innerWidth < 860 ? 2 : 1.6);
  W = innerWidth; H = innerHeight;
  canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
}
addEventListener('resize', resize); resize();

function draw(target, w, h, opts) {
  const o = Object.assign({ yaw: cam.yaw, pitch: cam.pitch, tanA: cam.tan, d: cam.d, mix: GL.mix, tanB: GL.tanB, blur: GL.blur, offB: GL.offB, fade: GL.fade, texA: GL.texA, texB: GL.texB, flip: 1, shift: GL.shift, phA: GL.phA, phB: GL.phB }, opts);
  gl.bindFramebuffer(gl.FRAMEBUFFER, target);
  gl.viewport(0, 0, w, h);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, o.texA);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, o.texB);
  gl.uniform1f(U.uMix, o.mix); gl.uniform1f(U.uYaw, o.yaw); gl.uniform1f(U.uPitch, o.pitch);
  gl.uniform1f(U.uTanA, o.tanA); gl.uniform1f(U.uTanB, o.tanB); gl.uniform1f(U.uAspect, w / h);
  gl.uniform1f(U.uD, o.d); gl.uniform1f(U.uBlur, o.blur); gl.uniform1f(U.uOffB, o.offB); gl.uniform1f(U.uFade, o.fade);
  gl.uniform2f(U.uFlip, 1, o.flip); gl.uniform2f(U.uShift, o.shift[0], o.shift[1]);
  gl.uniform2f(U.uPhA, o.phA[0], o.phA[1]); gl.uniform2f(U.uPhB, o.phB[0], o.phB[1]);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
}

/** a still of one direction of a room, for the product card and the room tabs (rendered off screen) */
function snapshot(tex, yaw, pitch, tan, w, h, quality = 0.86, ph = [0, 0]) {
  const fb = gl.createFramebuffer(), rt = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, rt);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, rt, 0);
  draw(fb, w, h, { yaw, pitch, tanA: tan, d: 0, mix: 0, blur: 0, fade: 1, texA: tex, flip: -1, shift: [0, 0], phA: ph });
  const px = new Uint8ClampedArray(w * h * 4);
  gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.deleteFramebuffer(fb); gl.deleteTexture(rt);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  c.getContext('2d').putImageData(new ImageData(px, w, h), 0, 0);
  return c.toDataURL('image/jpeg', quality);
}

/* ------------------------------------------------------------------ directions */
/** a photo room's lens: [tan of half its width angle, tan of half its height angle], or [0, 0] for a 360 picture */
function lens(sc) {
  if (!sc || sc.type !== 'photo') return [0, 0];
  const th = Math.tan(((sc.fov || 100) / 2) * DEG);
  return [th, th / (sc._aspect || sc.aspect || 2)];
}
/** the view a room opens at: for a photo, as wide as fits inside the picture */
function baseTan(sc = current) {
  const ph = lens(sc);
  if (!ph[0]) return sc && sc.band ? Math.min(BASE_TAN(), Math.tan(sc.band * 0.86 * DEG)) : BASE_TAN();
  return Math.max(MIN_TAN, Math.min(ph[1], ph[0] / (W / H)) * 0.9);
}
function uvToDir(u, v, sc = current) {
  const ph = lens(sc);
  if (ph[0]) { const x = (u - 0.5) * 2 * ph[0], y = (0.5 - v) * 2 * ph[1], n = Math.hypot(x, y, 1); return [x / n, y / n, -1 / n]; }
  const lon = (u - 0.5) * TAU, lat = (0.5 - v) * PI;
  return [Math.sin(lon) * Math.cos(lat), Math.sin(lat), -Math.cos(lon) * Math.cos(lat)];
}
function uvToAngles(u, v, sc = current) {
  const d = uvToDir(u, v, sc);
  return { yaw: Math.atan2(d[0], -d[2]), pitch: Math.asin(clamp(d[1], -1, 1)) };
}

/** world direction to screen pixels (null when behind the viewer) */
function project(dir) {
  const [x0, y0, z0] = dir;
  const cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw);
  const x = x0 * cy + z0 * sy, z1 = -x0 * sy + z0 * cy;
  const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
  const y = y0 * cp + z1 * sp, z = -y0 * sp + z1 * cp;
  const den = cam.d - z;
  if (den < 0.12) return null;
  const nx = x / den / cam.tan / (W / H), ny = y / den / cam.tan;
  return [(nx + 1) / 2 * W, (1 - ny) / 2 * H];
}

/** screen pixels to (u, v): used by the edit mode */
function screenToUV(px, py) {
  const s = [((px / W) * 2 - 1) * (W / H) * cam.tan, (1 - (py / H) * 2) * cam.tan];
  let c = [s[0], s[1], -1];
  const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
  c = [c[0], c[1] * cp - c[2] * sp, c[1] * sp + c[2] * cp];
  const cy = Math.cos(-cam.yaw), sy = Math.sin(-cam.yaw);
  c = [c[0] * cy + c[2] * sy, c[1], -c[0] * sy + c[2] * cy];
  const n = Math.hypot(...c); c = c.map((q) => q / n);
  const ph = lens(current);
  if (ph[0]) return { u: 0.5 + (c[0] / -c[2]) / (2 * ph[0]), v: 0.5 - (c[1] / -c[2]) / (2 * ph[1]) };
  const lon = Math.atan2(c[0], -c[2]), lat = Math.asin(c[1]);
  return { u: ((0.5 + lon / TAU) % 1 + 1) % 1, v: 0.5 - lat / PI };
}

/* ------------------------------------------------------------------ tweens */
const tweens = new Set();
function tween(dur, fn, ease = easeIO) {
  return new Promise((res) => {
    if (reduced) dur = Math.min(dur, 250);
    const t0 = performance.now();
    const tw = { step(now) { const t = clamp((now - t0) / dur, 0, 1); fn(ease(t), t); if (t >= 1) { tweens.delete(tw); res(); } } };
    tweens.add(tw);
  });
}

/* ------------------------------------------------------------------ content */
let CFG, scenes = [], products = {}, current = null, ready = false, moving = false, entered = false;
const texCache = new Map();      // url -> Promise<texture>
const snapCache = new Map();     // key -> dataURL

async function fetchBitmap(url, onProgress) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(url + ' ' + res.status);
  const total = +res.headers.get('content-length') || 0;
  let blob;
  if (onProgress && total && res.body) {
    const reader = res.body.getReader(); const chunks = []; let got = 0;
    for (;;) { const { done, value } = await reader.read(); if (done) break; chunks.push(value); got += value.length; onProgress(got / total); }
    blob = new Blob(chunks);
  } else blob = await res.blob();
  onProgress && onProgress(1);
  let bmp = await createImageBitmap(blob, { imageOrientation: 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  if (bmp.width > MAX_TEX) bmp = await createImageBitmap(blob, { resizeWidth: MAX_TEX, resizeHeight: Math.round(MAX_TEX * bmp.height / bmp.width), resizeQuality: 'high' });
  return bmp;
}
function loadTexture(url, onProgress) {
  if (!texCache.has(url)) texCache.set(url, fetchBitmap(url, onProgress).then((b) => { const t = makeTexture(b); t._aspect = b.width / b.height; return t; }));
  return texCache.get(url);
}

/** the room's best picture so far: its preview first, the full one when it lands */
function sceneTexture(sc, onProgress) {
  if (sc._tex) return Promise.resolve(sc._tex);
  const first = sc.preview || sc.image;
  return loadTexture(first, onProgress).then((t) => {
    sc._tex = t; if (t._aspect) sc._aspect = t._aspect;
    if (sc.preview && sc.image !== sc.preview) {
      loadTexture(sc.image).then((full) => {
        sc._tex = full; sc._sharp = true;
        if (GL.texA === t) GL.texA = full;
        if (GL.texB === t) GL.texB = full;
        sc._thumbs = null;                      // retake product stills from the sharp picture
        for (const k of [...snapCache.keys()]) if (k.startsWith(sc.id + '/')) snapCache.delete(k);
      }).catch(() => {});
    } else sc._sharp = true;
    return t;
  });
}

/* ------------------------------------------------------------------ points */
const spotsEl = $('#spots');
let spotEls = [];
const ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 13l6-6 6 6"/><path d="M6 19l6-6 6 6" opacity=".55"/></svg>';

function buildSpots(sc) {
  spotsEl.innerHTML = '';
  spotEls = sc.hotspots.map((h, i) => {
    const el = document.createElement('div');
    const p = h.product && products[h.product];
    const isGo = !!h.goto;
    el.className = 'spot' + (isGo ? ' spot--go' : '');
    el.style.setProperty('--delay', (i * 0.27) % 2.6 + 's');
    const title = isGo ? (h.label || 'Walk on') : p ? p.name : h.product;
    const small = isGo ? 'Walk to' : p ? p.collection : (EDIT ? 'missing product' : '');
    el.innerHTML =
      `<button class="spot__dot" type="button" aria-label="${title}"><span class="spot__ring"></span>${isGo ? `<span class="spot__arrow">${ARROW}</span>` : ''}</button>` +
      `<div class="spot__label"><span><small>${small}${EDIT ? ` · ${h.product || h.goto} (${h.u}, ${h.v})` : ''}</small><strong>${title}</strong></span></div>`;
    el.querySelector('.spot__dot').addEventListener('click', (e) => { e.stopPropagation(); isGo ? goTo(h.goto) : openCard(i); });
    spotsEl.appendChild(el);
    return { el, h, dir: uvToDir(h.u, h.v, sc) };
  });
}

function placeSpots() {
  for (const s of spotEls) {
    const p = project(s.dir);
    if (!p || p[0] < -60 || p[0] > W + 60 || p[1] < -60 || p[1] > H + 60) { s.el.classList.add('is-off'); continue; }
    s.el.classList.remove('is-off');
    s.el.style.transform = `translate3d(${p[0].toFixed(1)}px, ${p[1].toFixed(1)}px, 0)`;
    s.el.classList.toggle('is-left', p[0] > W * 0.68);
  }
}

/* ------------------------------------------------------------------ rooms */
const roomsEl = $('#rooms');
function buildRooms() {
  roomsEl.innerHTML = '';
  scenes.forEach((sc, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'room-tab'; b.dataset.id = sc.id;
    b.textContent = sc.name;
    b.addEventListener('click', () => goTo(sc.id));
    roomsEl.appendChild(b);
  });
}
function markRoom() {
  const i = scenes.indexOf(current);
  for (const b of roomsEl.children) b.setAttribute('aria-current', b.dataset.id === current.id ? 'true' : 'false');
  // on phones the tabs can scroll: keep the current room's tab in view
  const on = roomsEl.querySelector('[aria-current="true"]');
  if (on && roomsEl.scrollWidth > roomsEl.clientWidth) roomsEl.scrollTo({ left: on.offsetLeft - (roomsEl.clientWidth - on.offsetWidth) / 2, behavior: 'smooth' });
  $('#roomName').textContent = current.name;
  $('#roomIndex').textContent = `Room ${i + 1} of ${scenes.length}`;
}
function thumbRoom(sc) {
  if (!sc._tex) return;
  const img = roomsEl.querySelector(`[data-id="${sc.id}"] img`);
  const s = sc.start || {};
  if (img) img.src = snapshot(sc._tex, (s.yaw || 0) * DEG, (s.pitch || 0) * DEG, Math.min(0.5, baseTan(sc)), 192, 128, 0.82, lens(sc));
}

/* ------------------------------------------------------------------ product card */
const card = $('#card');
let cardIndex = -1;
const productSpots = () => current.hotspots.map((h, i) => ({ h, i })).filter((x) => x.h.product);

function productImage(sc, h) {
  const p = products[h.product] || {};
  if (p.image) return p.image;
  const key = `${sc.id}/${h.product}/${h.u}/${h.v}`;
  if (!snapCache.has(key)) {
    const a = uvToAngles(h.u, h.v, sc);
    snapCache.set(key, snapshot(sc._tex, a.yaw, a.pitch, h.zoom || (lens(sc)[0] ? 0.22 : 0.38), 900, 720, 0.86, lens(sc)));
  }
  return snapCache.get(key);
}

function lookAt(yaw, pitch, tan, dur = 1300) {
  const y0 = cam.yaw, p0 = cam.pitch, t0 = cam.tan;
  const dy = wrapAngle(yaw - y0);
  cam.vYaw = cam.vPitch = 0;
  return tween(dur, (k) => {
    cam.yaw = cam.tYaw = y0 + dy * k;
    cam.pitch = cam.tPitch = lerp(p0, pitch, k);
    cam.tan = cam.tTan = lerp(t0, tan, k);
  });
}

function openCard(i) {
  const h = current.hotspots[i]; const p = products[h.product];
  if (!p && !EDIT) return;
  cardIndex = i;
  closeBoard();
  const info = p || { name: h.product, collection: 'Missing in scenes.json', line: '', materials: [], size: '', price: '' };
  $('#cardCollection').textContent = info.collection || '';
  $('#cardName').textContent = info.name;
  $('#cardLine').textContent = info.line || '';
  $('#cardMaterials').innerHTML = (info.materials || []).map((m) => `<span>${m}</span>`).join('');
  $('#cardSize').textContent = info.size || '';
  $('#cardPrice').textContent = info.price || '';
  $('#cardEnquire').href = (CFG.contactUrl || '/contact/') + '?about=' + encodeURIComponent(info.name);
  const img = $('#cardImg'); img.classList.remove('is-in'); img.alt = info.name;
  img.onload = () => requestAnimationFrame(() => img.classList.add('is-in'));
  img.src = productImage(current, h);
  const list = productSpots(); const pos = list.findIndex((x) => x.i === i);
  $('#cardPos').textContent = `${pos + 1} / ${list.length}`;
  syncSave();
  card.classList.remove('is-open'); void card.offsetWidth;
  card.classList.add('is-open'); card.setAttribute('aria-hidden', 'false');
  spotEls.forEach((s, k) => s.el.classList.toggle('is-active', k === i));
  body.classList.add('has-looked');
  history.replaceState(null, '', `#${current.id}/${h.product}`);
  // turn to the piece, set beside the card
  const a = uvToAngles(h.u, h.v);
  const tan = Math.tan(31 * DEG);
  const mobile = innerWidth < 860;
  const yaw = mobile ? a.yaw : a.yaw + Math.atan(0.42 * (W / H) * tan);
  const pitch = mobile ? a.pitch - Math.atan(0.42 * tan) : a.pitch;
  lookAt(yaw, clamp(pitch, -1.3, 1.3), tan, 1400);
  idleAt = performance.now();
}
function closeCard(restore = true) {
  if (!card.classList.contains('is-open')) return;
  card.classList.remove('is-open'); card.setAttribute('aria-hidden', 'true');
  spotEls.forEach((s) => s.el.classList.remove('is-active'));
  cardIndex = -1;
  history.replaceState(null, '', location.pathname + location.search);
  if (restore) lookAt(cam.yaw, clamp(cam.pitch, -0.35, 0.35), baseTan(), 1100);
}
function stepCard(dir) {
  const list = productSpots(); if (!list.length) return;
  const pos = list.findIndex((x) => x.i === cardIndex);
  openCard(list[(pos + dir + list.length) % list.length].i);
}
$('#cardClose').addEventListener('click', () => closeCard());
$('#cardPrev').addEventListener('click', () => stepCard(-1));
$('#cardNext').addEventListener('click', () => stepCard(1));

/* ------------------------------------------------------------------ your selection (kept in this browser) */
const BOARD_KEY = 'mp-residence-selection';
const board = $('#board');
let saved = [];
try { saved = JSON.parse(localStorage.getItem(BOARD_KEY) || '[]'); } catch (e) { saved = []; }
const persist = () => { try { localStorage.setItem(BOARD_KEY, JSON.stringify(saved)); } catch (e) {} };
const isSaved = (scene, product) => saved.some((s) => s.scene === scene && s.product === product);

function syncSave() {
  const h = current && current.hotspots[cardIndex];
  const on = !!(h && isSaved(current.id, h.product));
  const b = $('#cardSave'); if (b) { b.setAttribute('aria-pressed', on); b.textContent = on ? 'Saved' : 'Save'; }
  const n = saved.length, bc = $('#boardCount'), bb = $('#boardBtn'); if (bc) bc.textContent = n; if (bb) bb.hidden = !n;
}
$('#cardSave')?.addEventListener('click', () => {
  const h = current.hotspots[cardIndex]; if (!h) return;
  if (isSaved(current.id, h.product)) saved = saved.filter((s) => !(s.scene === current.id && s.product === h.product));
  else { saved.push({ scene: current.id, product: h.product, img: productImageSmall(current, h) }); toast(`${products[h.product]?.name || 'Piece'} saved to your selection`); }
  persist(); syncSave(); renderBoard();
});
function productImageSmall(sc, h) {
  const p = products[h.product] || {};
  if (p.image) return p.image;
  const a = uvToAngles(h.u, h.v, sc);
  return snapshot(sc._tex, a.yaw, a.pitch, h.zoom || 0.3, 128, 108, 0.75, lens(sc));
}
function renderBoard() {
  const list = $('#boardList'); list.innerHTML = '';
  for (const s of saved) {
    const p = products[s.product]; if (!p) continue;
    const sc = scenes.find((x) => x.id === s.scene);
    const li = document.createElement('li');
    li.innerHTML = `<img alt="" src="${s.img || ''}"><span><strong>${p.name}</strong><small>${sc ? sc.name : ''} · ${p.price || ''}</small></span><button type="button" aria-label="Remove ${p.name}">✕</button>`;
    li.querySelector('button').addEventListener('click', (e) => { e.stopPropagation(); saved = saved.filter((x) => x !== s); persist(); syncSave(); renderBoard(); });
    li.addEventListener('click', async () => {
      closeBoard();
      if (!sc) return;
      if (sc !== current) await goTo(sc.id);
      const i = current.hotspots.findIndex((h) => h.product === s.product);
      if (i >= 0) openCard(i);
    });
    list.appendChild(li);
  }
  board.classList.toggle('is-empty', !saved.length);
  $('#boardEnquire').href = (CFG?.contactUrl || '/contact/') + '?about=' + encodeURIComponent(saved.map((s) => products[s.product]?.name).filter(Boolean).join(', '));
}
function openBoard() { closeCard(); renderBoard(); board.classList.add('is-open'); board.setAttribute('aria-hidden', 'false'); }
function closeBoard() { board.classList.remove('is-open'); board.setAttribute('aria-hidden', 'true'); }
$('#boardBtn')?.addEventListener('click', () => (board.classList.contains('is-open') ? closeBoard() : openBoard()));
$('#boardClose').addEventListener('click', closeBoard);

/* ------------------------------------------------------------------ walking between rooms */
async function goTo(id, viaSpot = true) {
  const next = scenes.find((s) => s.id === id);
  if (!next || next === current || moving) return;
  moving = true; body.classList.add('is-moving');
  closeCard(false); closeBoard();
  const texP = sceneTexture(next);
  // 1. turn to face the way the arrow points, at eye level (or keep looking ahead from the room tabs)
  const door = viaSpot && current.hotspots.find((h) => h.goto === id);
  const a = door ? uvToAngles(door.u, door.v) : { yaw: cam.yaw, pitch: 0 };
  {
    const y0 = cam.yaw, p0 = cam.pitch, t0 = cam.tan, dy = wrapAngle(a.yaw - y0), tEye = baseTan() * 0.92;
    await tween(door ? Math.min(1100, 500 + Math.abs(dy) * 500) : 300, (k) => {
      cam.yaw = cam.tYaw = y0 + dy * k; cam.pitch = cam.tPitch = lerp(p0, -0.04, k);
      cam.tan = cam.tTan = lerp(t0, tEye, k);
    });
  }
  // the next room's picture is ready before anything moves, so the walk never stops half way (zoomed in) to wait for it
  const tex = await texP;
  // 2. one continuous step through: the old room drifts gently forward and fades while the new one settles in from a
  //    little wider, with a soft blur and the slight rise and fall of a step
  const s = next.start || {};
  GL.texB = tex; GL.phB = lens(next); GL.offB = (s.yaw || 0) * DEG - cam.yaw;
  const pS = cam.pitch, tS = cam.tan, base = baseTan(next);
  await tween(1500, (k) => {
    GL.mix = easeIO(clamp(k * 1.25 - 0.1, 0, 1));
    cam.tan = cam.tTan = Math.exp(lerp(Math.log(tS), Math.log(tS * 0.7), easeIO(k)));
    GL.tanB = Math.exp(lerp(Math.log(base * (GL.phB[0] ? 1.15 : 1.35)), Math.log(base), easeOut(k)));
    cam.pitch = cam.tPitch = lerp(pS, (s.pitch || 0) * DEG, easeOut(k)) + 0.02 * Math.sin(k * PI);
    GL.blur = 0.45 * Math.sin(k * PI);
  }, (t) => t);
  // 3. the new room becomes the room
  cam.yaw = cam.tYaw = cam.yaw + GL.offB; cam.tan = cam.tTan = base;
  GL.texA = tex; GL.phA = GL.phB; GL.texB = blank; GL.phB = [0, 0]; GL.mix = 0; GL.offB = 0; GL.blur = 0;
  current = next; buildSpots(current); markRoom();
  
  history.replaceState(null, '', location.pathname + location.search);
  moving = false; body.classList.remove('is-moving');
  idleAt = performance.now();
}

/* ------------------------------------------------------------------ looking around */
let drag = null, idleAt = performance.now(), autoOn = !reduced, looked = 0;
const pointers = new Map();
canvas.addEventListener('pointerdown', (e) => {
  if (!entered || moving) return;
  canvas.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, [e.clientX, e.clientY]);
  if (pointers.size === 2) { const [a, b] = [...pointers.values()]; drag = { pinch: Math.hypot(a[0] - b[0], a[1] - b[1]), tan: cam.tTan }; return; }
  drag = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), moved: 0 };
  cam.vYaw = cam.vPitch = 0;
  canvas.classList.add('is-dragging');
});
canvas.addEventListener('pointermove', (e) => {
  if (!pointers.has(e.pointerId) || !drag) return;
  pointers.set(e.pointerId, [e.clientX, e.clientY]);
  if (drag.pinch) {
    const [a, b] = [...pointers.values()];
    cam.tTan = clamp(drag.tan * drag.pinch / Math.max(20, Math.hypot(a[0] - b[0], a[1] - b[1])), MIN_TAN, MAX_TAN); return;
  }
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  const k = (2 * Math.atan(cam.tan)) / H;          // one screen height is one field of view
  cam.tYaw -= dx * k; cam.tPitch = clamp(cam.tPitch + dy * k, -1.45, 1.45);
  const now = performance.now(), dt = Math.max(1, now - drag.t);
  cam.vYaw = (-dx * k / dt) * 16; cam.vPitch = (dy * k / dt) * 16;
  drag.x = e.clientX; drag.y = e.clientY; drag.t = now; drag.moved += Math.abs(dx) + Math.abs(dy);
  looked += Math.abs(dx); if (looked > 160) body.classList.add('has-looked');
  idleAt = now;
});
function endDrag(e) {
  pointers.delete(e.pointerId);
  if (!drag) return;
  if (drag.pinch) { drag = pointers.size ? null : null; return; }
  if (performance.now() - drag.t > 80) cam.vYaw = cam.vPitch = 0;
  if (drag.moved < 6 && e.type === 'pointerup') onTap(e);
  drag = null; canvas.classList.remove('is-dragging'); idleAt = performance.now();
}
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);
canvas.addEventListener('wheel', (e) => {
  if (!entered) return; e.preventDefault();
  cam.tTan = clamp(cam.tTan * Math.exp(e.deltaY * 0.0012), MIN_TAN, MAX_TAN); idleAt = performance.now();
}, { passive: false });

function onTap(e) {
  if (EDIT) {
    const { u, v } = screenToUV(e.clientX, e.clientY);
    const snippet = `{ "u": ${u.toFixed(5)}, "v": ${v.toFixed(5)}, "product": "" }`;
    navigator.clipboard?.writeText(snippet).catch(() => {});
    console.log('[residence] point', snippet);
    toast(`Copied: ${snippet}`, 4000);
    const m = document.createElement('i'); m.className = 'edit-mark'; m.style.left = e.clientX + 'px'; m.style.top = e.clientY + 'px';
    document.body.appendChild(m); setTimeout(() => m.remove(), 2500);
    return;
  }
  if (card.classList.contains('is-open')) closeCard();
  else if (board.classList.contains('is-open')) closeBoard();
}

addEventListener('keydown', (e) => {
  if (!entered) return;
  if (e.key === 'Escape') { closeCard(); closeBoard(); }
  const step = 0.14;
  if (e.key === 'ArrowLeft') { if (card.classList.contains('is-open')) stepCard(-1); else cam.tYaw -= step; }
  if (e.key === 'ArrowRight') { if (card.classList.contains('is-open')) stepCard(1); else cam.tYaw += step; }
  if (e.key === 'ArrowUp') cam.tPitch = clamp(cam.tPitch + step, -1.45, 1.45);
  if (e.key === 'ArrowDown') cam.tPitch = clamp(cam.tPitch - step, -1.45, 1.45);
  if (e.key === '+' || e.key === '=') cam.tTan = clamp(cam.tTan * 0.85, MIN_TAN, MAX_TAN);
  if (e.key === '-') cam.tTan = clamp(cam.tTan / 0.85, MIN_TAN, MAX_TAN);
  idleAt = performance.now();
});

/* slow turn when nobody is looking */


/* full screen */
$('#fsBtn')?.addEventListener('click', () => {
  if (document.fullscreenElement) document.exitFullscreen?.(); else document.documentElement.requestFullscreen?.().catch(() => {});
});

/* look with the phone */
const motionBtn = $('#motionBtn');
let motion = null;
if ('DeviceOrientationEvent' in window && matchMedia('(pointer: coarse)').matches) motionBtn.hidden = false;
function onOrient(e) {
  if (e.alpha == null) return;
  if (!motion.base) motion.base = { a: e.alpha, b: e.beta, yaw: cam.tYaw, pitch: cam.tPitch };
  const da = wrapAngle((e.alpha - motion.base.a) * DEG);
  cam.tYaw = motion.base.yaw - da;
  cam.tPitch = clamp(motion.base.pitch + (e.beta - motion.base.b) * DEG, -1.45, 1.45);
  idleAt = performance.now();
}
motionBtn.addEventListener('click', async () => {
  if (motion) { removeEventListener('deviceorientation', onOrient); motion = null; motionBtn.setAttribute('aria-pressed', 'false'); return; }
  try { if (DeviceOrientationEvent.requestPermission && (await DeviceOrientationEvent.requestPermission()) !== 'granted') return; } catch (e) { return; }
  motion = { base: null }; addEventListener('deviceorientation', onOrient); motionBtn.setAttribute('aria-pressed', 'true');
  toast('Move your phone to look around');
});

/* leaving for the website */
for (const a of [$('#siteLink'), $('#brandLink')]) {
  a.addEventListener('click', (e) => {
    e.preventDefault();
    try { sessionStorage.setItem('mp-from-welcome', '1'); } catch (err) {}
    body.classList.add('is-moving');
    music.fade(0, 0.8);
    tween(900, (k) => { GL.fade = 1 - k; cam.tTan = cam.tan = lerp(cam.tan, cam.tan * 0.7, k); }).then(() => { location.href = a.getAttribute('href'); });
  });
}

/* ------------------------------------------------------------------ toast */
let toastT = 0;
function toast(msg, ms = 2200) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('is-on');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('is-on'), ms);
}

/* ------------------------------------------------------------------ the frame loop */
let last = performance.now(), introSpin = true, autoDir = 1;

/** in a photo room the view stays inside the picture: zoom no wider than it, turns only as far as its edges */
function keepInPhoto() {
  const ph = lens(current);
  if (!ph[0]) {
    // a 360 room made from a photo (scripts/photo-to-360.mjs): the view stays mostly within the photo's own height
    if (!current || !current.band) return;
    const band = current.band * DEG;
    cam.tTan = Math.min(cam.tTan, Math.tan(band * 0.95));
    const maxPitch = Math.max(0, band - Math.atan(cam.tTan) + 0.03);
    cam.tPitch = clamp(cam.tPitch, -maxPitch, maxPitch);
    return;
  }
  const asp = W / H;
  cam.tTan = Math.min(cam.tTan, Math.min(ph[1], ph[0] / asp) * 0.98);
  const maxYaw = Math.max(0, Math.atan(ph[0]) - Math.atan(cam.tTan * asp) - 0.01);
  const maxPitch = Math.max(0, Math.atan(ph[1]) - Math.atan(cam.tTan) - 0.01);
  if (cam.tYaw > maxYaw) { cam.tYaw = maxYaw; autoDir = -1; cam.vYaw = 0; }
  if (cam.tYaw < -maxYaw) { cam.tYaw = -maxYaw; autoDir = 1; cam.vYaw = 0; }
  cam.tPitch = clamp(cam.tPitch, -maxPitch, maxPitch);
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  for (const tw of [...tweens]) tw.step(now);
  if (!moving && entered) {
    // inertia, then easing toward the targets
    if (!drag) {
      cam.tYaw += cam.vYaw; cam.tPitch = clamp(cam.tPitch + cam.vPitch, -1.45, 1.45);
      cam.vYaw *= 0.92; cam.vPitch *= 0.92;
      if (autoOn && !motion && cardIndex < 0 && now - idleAt > 3500 && !EDIT) cam.tYaw += autoDir * dt * 0.035 * Math.min(1, (now - idleAt - 3500) / 2500);
    }
    keepInPhoto();
    const k = 1 - Math.pow(0.0008, dt);
    cam.yaw += (cam.tYaw - cam.yaw) * k; cam.pitch += (cam.tPitch - cam.pitch) * k; cam.tan += (cam.tTan - cam.tan) * k;
  } else if (!entered && introSpin && ready) {
    if (lens(current)[0]) introT += dt; else cam.yaw += dt * 0.025;   // the room drifts slowly in the welcome frame
    placeWindow();
  }
  draw(null, canvas.width, canvas.height);
  if (entered) placeSpots();
  
  requestAnimationFrame(frame);
}

/* ------------------------------------------------------------------ start */
async function start() {
  try {
    CFG = await (await fetch('scenes.json', { cache: 'no-cache' })).json();
  } catch (e) { toast('Could not read scenes.json'); throw e; }
  scenes = CFG.scenes || []; products = CFG.products || {};
  if (!scenes.length) throw new Error('scenes.json has no scenes');
  $('#brandLink').setAttribute('href', CFG.siteUrl || '/');
  buildRooms(); renderBoard(); syncSave();

  // a deep link (#lounge/mirror) opens that room and that piece
  const [hashScene, hashProduct] = decodeURIComponent(location.hash.slice(1)).split('/');
  current = scenes.find((s) => s.id === hashScene) || scenes[0];

  const bar = $('#introBar'), count = $('#introCount');
  const tex = await sceneTexture(current, (p) => { bar.style.transform = `scaleX(${p})`; count.textContent = Math.round(p * 100) + '%'; });
  GL.texA = tex; GL.phA = lens(current); ready = true;
  buildSpots(current); markRoom(); thumbRoom(current);
  // the room itself, drifting slowly inside the welcome's frame
  const s = current.start || {};
  cam.d = 0; cam.pitch = (s.pitch || 0) * DEG + 0.03; cam.yaw = (s.yaw || 0) * DEG - 0.5;
  placeWindow();
  const er = $('#edRoom'); if (er) er.textContent = current.name;
  tween(2600, (k) => { GL.fade = k; }, easeOut);
  $('#introProgress').hidden = true;
  $('#intro').classList.add('is-ready');
  $('#enterBtn').classList.remove('is-waiting');
  if (EDIT) { toast('Edit mode: click the room to copy a point', 4000); stepInside(); }
  else if (wantEnter) stepInside(hashProduct);

  // the other rooms load quietly behind; on phones and tablets one at a time and a little later, so the first room stays quick
  const others = scenes.filter((sc) => sc !== current);
  if (matchMedia('(max-width: 1024px), (pointer: coarse)').matches) {
    const next = () => { const sc = others.shift(); if (sc) sceneTexture(sc).then(() => thumbRoom(sc)).catch(() => {}).then(() => setTimeout(next, 600)); };
    setTimeout(next, 2500);
  } else for (const sc of others) sceneTexture(sc).then(() => thumbRoom(sc)).catch(() => {});
}

/** the welcome's window: kept exactly on the frame, the room centred and framed in it; open (0..1) grows it to the screen */
let windowOpen = 0, introT = 0;
function placeWindow() {
  const f = $('#edFrame'), w = $('#edWindow'); if (!f || !w) return;
  const r = f.getBoundingClientRect(), k = easeIO(windowOpen);
  const x = lerp(r.left, 0, k), y = lerp(r.top, 0, k), ww = lerp(r.width, W, k), hh = lerp(r.height, H, k);
  w.style.setProperty('--wx', x + 'px'); w.style.setProperty('--wy', y + 'px'); w.style.setProperty('--ww', ww + 'px'); w.style.setProperty('--wh', hh + 'px');
  const cx = x + ww / 2, cy = y + hh / 2;
  GL.shift = [(cx / W * 2 - 1), -(cy / H * 2 - 1)];
  if (stepped) return;
  const ph = lens(current);
  if (ph[0]) {
    // the picture fills the frame (a wide frame shows a wide band of it), and slowly comes a little closer and back
    const fa = ww / hh, half = Math.min(ph[1], ph[0] / fa) * (0.97 - 0.05 * (0.5 - 0.5 * Math.cos(introT * 0.35)));
    cam.tan = half / Math.max(0.2, hh / H);
    cam.yaw = 0; cam.pitch = (Math.min(ph[1], ph[0] / fa) - half) * 0.6 * Math.sin(introT * 0.2);
  } else cam.tan = Math.tan(Math.min(30, (current && current.band ? current.band * 0.86 : 30)) * DEG) / Math.max(0.2, hh / H);   // the room fills the frame
}
addEventListener('resize', () => { if (!entered) placeWindow(); });
for (const b of document.querySelectorAll('[data-enter]')) b.addEventListener('click', () => $('#enterBtn').click());

async function stepInside(product) {
  if (stepped) return; stepped = true;
  const intro = $('#intro');
  intro.classList.add('is-leaving');
  // the frame opens to the whole screen while the camera starts to rise
  tween(EDIT ? 10 : 1300, (k) => { windowOpen = k; placeWindow(); }, (t) => t).then(() => { GL.shift = [0, 0]; intro.classList.add('is-gone'); });
  body.classList.remove('is-loading'); body.classList.add('is-intro');
  introSpin = false;
  const s = current.start || {};
  const yaw1 = (s.yaw || 0) * DEG, p1 = (s.pitch || 0) * DEG, base = baseTan();
  const planetTan = H > W ? 1.5 : 2.2;
  if (lens(current)[0]) {
    // the frame opens and the camera steps into the picture: from the framed band to the room's own view
    const tw0 = cam.tan, p0 = cam.pitch;
    await tween(EDIT ? 10 : 1900, (k) => {
      const f = $('#edFrame').getBoundingClientRect(), kk = easeIO(windowOpen);
      const hh = lerp(f.height, H, kk), fa = lerp(f.width, W, kk) / hh, ph = lens(current);
      const fit = Math.min(ph[1], ph[0] / fa) * 0.97 / Math.max(0.2, hh / H);   // what keeps the frame filled as it grows
      cam.tan = Math.exp(lerp(Math.log(Math.min(tw0, fit)), Math.log(Math.min(base, fit)), easeIO(k)));
      cam.pitch = lerp(p0, p1, easeIO(k)); cam.yaw = lerp(0, yaw1, easeIO(k));
    }, (t) => t);
    cam.d = 0; GL.shift = [0, 0]; cam.tYaw = cam.yaw; cam.tPitch = cam.pitch; cam.tTan = base;
    entered = true; idleAt = performance.now();
    body.classList.remove('is-intro');
    setTimeout(() => body.classList.add('has-looked'), 14000);
    if (product) { const i = current.hotspots.findIndex((h) => h.product === product); if (i >= 0) setTimeout(() => openCard(i), 400); }
    else setTimeout(peekSpot, 1200);
    return;
  }
  // 1. the camera pulls up out of the room into the little planet, turning as it rises
  {
    const y0 = cam.yaw, p0 = cam.pitch, t0 = cam.tan;
    await tween(EDIT ? 10 : 1500, (k) => {
      cam.d = easeIO(k);
      cam.pitch = lerp(p0, -PI / 2, easeIO(k));
      cam.yaw = y0 + 1.1 * easeIO(k);
      cam.tan = Math.exp(lerp(Math.log(t0), Math.log(planetTan), easeIO(k)));
    }, (t) => t);
  }
  // 2. and swirls down into the room: it unrolls around you and you stand up in it
  const y0 = cam.yaw, t0 = cam.tan;
  const yawEnd = y0 + wrapAngle(yaw1 - y0);                                  // the short way round
  await tween(EDIT ? 10 : 3400, (k) => {
    cam.d = 1 - easeIO(clamp(k * 1.1, 0, 1));
    cam.pitch = lerp(-PI / 2, p1, easeIO(k));
    cam.yaw = lerp(y0, yawEnd, easeOut(k));
    cam.tan = Math.exp(lerp(Math.log(t0), Math.log(base), easeIO(k)));
  }, (t) => t);
  cam.d = 0; GL.shift = [0, 0]; cam.tYaw = cam.yaw; cam.tPitch = cam.pitch; cam.tTan = cam.tan;
  entered = true; idleAt = performance.now();
  body.classList.remove('is-intro');
  setTimeout(() => body.classList.add('has-looked'), 14000);
  if (product) { const i = current.hotspots.findIndex((h) => h.product === product); if (i >= 0) setTimeout(() => openCard(i), 400); }
  else setTimeout(peekSpot, 1600);
}

/** Straight in from the approach film (js/approach.js): the film ends on this room's opening view, so the welcome
    frame and the swirl are skipped: the room is simply there, at its start view, and the tour begins. */
async function enterDirect() {
  if (stepped) return;
  while (!ready) await new Promise((r) => setTimeout(r, 60));   // the room's picture is still loading
  stepped = true; introSpin = false;
  const intro = $('#intro'); intro.classList.add('is-leaving', 'is-gone');
  windowOpen = 1; placeWindow(); GL.shift = [0, 0];
  body.classList.remove('is-loading', 'is-intro');
  const s = current.start || {};
  cam.d = 0; cam.yaw = (s.yaw || 0) * DEG; cam.pitch = (s.pitch || 0) * DEG; cam.tan = baseTan();
  cam.tYaw = cam.yaw; cam.tPitch = cam.pitch; cam.tTan = cam.tan;
  GL.fade = 1;
  // the first room opens as a little planet: the view lifts up and curls into a small round world, turning, then
  // unrolls back down around you to the room's opening view (a full 360 picture only, and not with reduced motion)
  // (it plays after this returns, so the walk-in film can fade away first and the planet is seen)
  const settle = () => { entered = true; idleAt = performance.now(); setTimeout(() => body.classList.add('has-looked'), 14000); setTimeout(peekSpot, 1400); };
  if (!reduced && !lens(current)[0]) (async () => {
    body.classList.add('is-intro');
    const y0 = cam.yaw, p0 = cam.pitch, t0 = cam.tan, base = t0, planetTan = H > W ? 1.5 : 2.2;
    await new Promise((r) => setTimeout(r, 700));   // the film's fade
    await tween(1500, (k) => {
      cam.d = easeIO(k);
      cam.pitch = lerp(p0, -PI / 2, easeIO(k));
      cam.yaw = y0 + 1.1 * easeIO(k);
      cam.tan = Math.exp(lerp(Math.log(t0), Math.log(planetTan), easeIO(k)));
    }, (t) => t);
    const y1 = cam.yaw, t1 = cam.tan, yawEnd = y0 + 2 * PI;   // on round the same way, a full turn, back to the start view
    await tween(3000, (k) => {
      cam.d = 1 - easeIO(clamp(k * 1.1, 0, 1));
      cam.pitch = lerp(-PI / 2, p0, easeIO(k));
      cam.yaw = lerp(y1, yawEnd, easeOut(k));
      cam.tan = Math.exp(lerp(Math.log(t1), Math.log(base), easeIO(k)));
    }, (t) => t);
    cam.d = 0; cam.tYaw = cam.yaw; cam.tPitch = cam.pitch; cam.tTan = cam.tan;
    body.classList.remove('is-intro');
    settle();
  })();
  else settle();
}
/** Back to the room's opening view (where the approach film ends), for walking in again after walking out. */
function resetView() {
  const s = current.start || {};
  cam.d = 0; cam.yaw = cam.tYaw = (s.yaw || 0) * DEG; cam.pitch = cam.tPitch = (s.pitch || 0) * DEG; cam.tan = cam.tTan = baseTan();
  idleAt = performance.now();
}
/** Scrolling up can walk back out through the glass: only from the first room, with no piece open, and not zoomed out. */
function canReverse() {
  return entered && !moving && cardIndex < 0 && current === scenes[0] && cam.tTan <= baseTan() * 1.02;
}
window.__residence = { enterDirect, resetView, canReverse, get ready() { return ready; }, music };

/** after arriving, one point shows its name for a moment, so it is clear the points can be touched */
function peekSpot() {
  if (cardIndex >= 0 || moving) return;
  const vis = spotEls.find((s) => !s.el.classList.contains('is-off') && !s.h.goto);
  if (!vis) return;
  vis.el.classList.add('is-peek'); setTimeout(() => vis.el.classList.remove('is-peek'), 2600);
}

/* the welcome's words: split the title into letters, then reveal everything in order */
let stepped = false, wantEnter = false;
for (const line of document.querySelectorAll('[data-chars]')) {
  const d0 = parseFloat(line.dataset.delay || 0); const text = line.textContent; line.textContent = '';
  [...text].forEach((ch, i) => { const s = document.createElement('span'); s.className = 'ch'; s.textContent = ch; s.style.setProperty('--d', (d0 + i * 0.045).toFixed(3) + 's'); line.appendChild(s); });
}
for (const el of document.querySelectorAll('[data-reveal]')) el.style.setProperty('--d', el.dataset.reveal + 's');
requestAnimationFrame(() => requestAnimationFrame(() => $('#intro').classList.add('is-revealed')));
$('#enterBtn').addEventListener('click', () => {
  music.start();                                   // the click lets the browser start the sound
  const [, hashProduct] = decodeURIComponent(location.hash.slice(1)).split('/');
  if (ready) stepInside(hashProduct);
  else { wantEnter = true; $('#enterBtn').classList.add('is-waiting'); }   // still loading: go in the moment the room is there
});

makeButtons();

/* sound: the button in the top bar, quiet while the tab is hidden */
const soundBtn = $('#soundBtn');
const syncSound = () => { soundBtn.setAttribute('aria-pressed', music.on); soundBtn.setAttribute('aria-label', music.on ? 'Sound off' : 'Sound on'); };
syncSound();
soundBtn.addEventListener('click', () => { music.toggle(); syncSound(); });
document.addEventListener('visibilitychange', () => music.fade(document.hidden ? 0 : 1));
// the music is fetched ahead on computers; on phones and tablets only once the visitor first touches the page
if (matchMedia('(max-width: 1024px), (pointer: coarse)').matches) ['pointerdown', 'keydown', 'touchstart'].forEach((ev) => addEventListener(ev, () => music.prefetch(), { once: true, passive: true }));
else music.prefetch();

requestAnimationFrame(frame);
start().catch((e) => { console.error(e); const c = $('#introCount'); c.textContent = 'Could not open the residence'; });
