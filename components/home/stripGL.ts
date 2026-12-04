/**
 * The home screen's photos and wordmark drawn with WebGL, so they can be bent like water (as on the reference site):
 *  pass 1 draws each photo into an offscreen picture of the strip (cover fit, the slide inside its frame, the hover zoom);
 *  pass 2 draws that picture through the lens: a soft bulge that follows the pointer while it moves, the sideways bow
 *  while the strip moves fast, and the ring that runs out from a click.
 * WebGL2 only; the page keeps the plain images when it is not there.
 */

export type GLCard = { tex: number; x: number; y: number; w: number; h: number; mx: number; mw: number; mh: number; zoom: number };
// a piece of text drawn into a texture (see HomePage: the wordmark letters, INTERIORS), shown only inside its clip
export type GLText = { key: string; x: number; y: number; w: number; h: number; clip: [number, number, number, number] };
export type GLFrame = {
  cards: GLCard[];
  texts: GLText[];
  pointer: [number, number];
  radius: number;
  strength: number;
  curveX: number;
  pulse: { x: number; y: number; radius: number; width: number; amplitude: number } | null;
};

const VERT = `#version 300 es
uniform vec4 uRect;
uniform vec2 uRes;
out vec2 vPx;
void main() {
  vec2 c = vec2(float(gl_VertexID & 1), float((gl_VertexID >> 1) & 1));
  vec2 px = uRect.xy + c * uRect.zw;
  vPx = px;
  gl_Position = vec4(px.x / uRes.x * 2.0 - 1.0, 1.0 - px.y / uRes.y * 2.0, 0.0, 1.0);
}`;

const PHOTO = `#version 300 es
precision highp float;
in vec2 vPx;
uniform sampler2D uTex;
uniform vec4 uMedia;
uniform vec2 uImg;
uniform float uZoom;
out vec4 outColor;
void main() {
  vec2 p = (vPx - uMedia.xy) / uMedia.zw;
  p = (p - 0.5) / uZoom + 0.5;
  float ra = uMedia.z / uMedia.w;
  float ri = uImg.x / uImg.y;
  vec2 s = ra > ri ? vec2(1.0, ri / ra) : vec2(ra / ri, 1.0);
  outColor = texture(uTex, (p - 0.5) * s + 0.5);
}`;

// the reference's screen pass: lens at the pointer, bow across, ring from a click
const LENS = `#version 300 es
precision highp float;
in vec2 vPx;
uniform sampler2D uTexture;
uniform vec2 uRes;
uniform vec2 uPointer;
uniform float uRadius;
uniform float uStrength;
uniform float uCurveX;
uniform float uCurveEdge;
uniform vec2 uPulse;
uniform float uPulseRadius;
uniform float uPulseWidth;
uniform float uPulseAmplitude;
out vec4 outColor;
void main() {
  vec2 delta = vPx - uPointer;
  float d = length(delta) / uRadius;
  float spot = exp(-d * d * 2.0);
  float bowX = 0.0;
  if (uCurveX != 0.0) {
    float down = max(sin(3.14159265 * vPx.y / uRes.y), 0.0);
    float edge = smoothstep(0.0, uCurveEdge, vPx.x) * smoothstep(0.0, uCurveEdge, uRes.x - vPx.x);
    bowX = uCurveX * down * edge;
  }
  vec2 ring = vec2(0.0);
  if (uPulseAmplitude != 0.0) {
    vec2 pd = vPx - uPulse;
    float pl = length(pd);
    float th = max(uPulseWidth * uPulseRadius, 1.0);
    float f = (pl - uPulseRadius) / th;
    ring = (pd / max(pl, 1.0)) * (uPulseAmplitude * exp(-f * f));
  }
  vec2 src = vPx - delta * (spot * uStrength) - vec2(bowX, 0.0) - ring;
  outColor = vec4(texture(uTexture, vec2(src.x / uRes.x, 1.0 - src.y / uRes.y)).rgb, 1.0);
}`;

function compile(gl: WebGL2RenderingContext, fs: string) {
  const mk = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader');
    return s;
  };
  const p = gl.createProgram()!;
  gl.attachShader(p, mk(gl.VERTEX_SHADER, VERT));
  gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'link');
  const u = (n: string) => gl.getUniformLocation(p, n);
  return { p, u };
}

export function createStripGL(canvas: HTMLCanvasElement, bg: [number, number, number]) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, premultipliedAlpha: true, powerPreference: 'high-performance' });
  if (!gl) return null;
  let photo: ReturnType<typeof compile>, lens: ReturnType<typeof compile>;
  try {
    photo = compile(gl, PHOTO);
    lens = compile(gl, LENS);
  } catch {
    return null;
  }
  const vao = gl.createVertexArray();
  const fbo = gl.createFramebuffer();
  let screen: WebGLTexture | null = null;
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  const maxAniso = aniso ? Math.min(8, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)) : 0;
  const textures: ({ t: WebGLTexture; w: number; h: number } | null)[] = [];
  const words = new Map<string, WebGLTexture>();
  let DPR = 1;

  function uploadText(key: string, src: HTMLCanvasElement) {
    if (words.has(key)) return;
    const t = gl!.createTexture()!;
    gl!.bindTexture(gl!.TEXTURE_2D, t);
    gl!.pixelStorei(gl!.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA, gl!.RGBA, gl!.UNSIGNED_BYTE, src);
    gl!.pixelStorei(gl!.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, gl!.LINEAR);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MAG_FILTER, gl!.LINEAR);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_S, gl!.CLAMP_TO_EDGE);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_T, gl!.CLAMP_TO_EDGE);
    words.set(key, t);
  }
  const hasText = (key: string) => words.has(key);
  let W = 1, H = 1, PW = 1, PH = 1;

  // true when this call put the photo on the GPU (the page sends at most one a frame)
  function upload(i: number, img: HTMLImageElement) {
    if (textures[i] || !img.complete || !img.naturalWidth) return false;
    const t = gl!.createTexture()!;
    gl!.bindTexture(gl!.TEXTURE_2D, t);
    gl!.pixelStorei(gl!.UNPACK_FLIP_Y_WEBGL, false);
    gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA, gl!.RGBA, gl!.UNSIGNED_BYTE, img);
    gl!.generateMipmap(gl!.TEXTURE_2D);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, gl!.LINEAR_MIPMAP_LINEAR);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MAG_FILTER, gl!.LINEAR);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_S, gl!.CLAMP_TO_EDGE);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_T, gl!.CLAMP_TO_EDGE);
    if (aniso && maxAniso) gl!.texParameterf(gl!.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, maxAniso);
    textures[i] = { t, w: img.naturalWidth, h: img.naturalHeight };
    return true;
  }

  function resize(w: number, h: number, dpr: number) {
    W = Math.max(1, w); H = Math.max(1, h); DPR = dpr;
    PW = Math.max(1, Math.round(W * dpr)); PH = Math.max(1, Math.round(H * dpr));
    canvas.width = PW; canvas.height = PH;
    if (screen) gl!.deleteTexture(screen);
    screen = gl!.createTexture();
    gl!.bindTexture(gl!.TEXTURE_2D, screen);
    gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA, PW, PH, 0, gl!.RGBA, gl!.UNSIGNED_BYTE, null);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, gl!.LINEAR);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MAG_FILTER, gl!.LINEAR);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_S, gl!.CLAMP_TO_EDGE);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_T, gl!.CLAMP_TO_EDGE);
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, fbo);
    gl!.framebufferTexture2D(gl!.FRAMEBUFFER, gl!.COLOR_ATTACHMENT0, gl!.TEXTURE_2D, screen, 0);
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, null);
  }

  function render(f: GLFrame) {
    const g = gl!;
    g.bindVertexArray(vao);
    // 1. the photos, into the strip picture
    g.bindFramebuffer(g.FRAMEBUFFER, fbo);
    g.viewport(0, 0, PW, PH);
    g.clearColor(bg[0], bg[1], bg[2], 1);
    g.clear(g.COLOR_BUFFER_BIT);
    g.useProgram(photo.p);
    g.uniform2f(photo.u('uRes'), W, H);
    g.uniform1i(photo.u('uTex'), 0);
    g.activeTexture(g.TEXTURE0);
    for (const c of f.cards) {
      const t = textures[c.tex];
      if (!t || c.x > W || c.x + c.w < 0 || c.h <= 0) continue;
      g.bindTexture(g.TEXTURE_2D, t.t);
      g.uniform4f(photo.u('uRect'), c.x, c.y, c.w, c.h);
      g.uniform4f(photo.u('uMedia'), c.mx, c.y, c.mw, c.mh);
      g.uniform2f(photo.u('uImg'), t.w, t.h);
      g.uniform1f(photo.u('uZoom'), c.zoom);
      g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
    }
    // the words, over the page colour, each cut to its own mask
    g.enable(g.BLEND);
    g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
    g.enable(g.SCISSOR_TEST);
    g.uniform1f(photo.u('uZoom'), 1);
    for (const t of f.texts) {
      const tex = words.get(t.key);
      if (!tex) continue;
      const [cx, cy, cw, ch] = t.clip;
      const sx = Math.max(0, Math.floor(cx * DPR)), sy = Math.max(0, Math.floor(PH - (cy + ch) * DPR));
      g.scissor(sx, sy, Math.max(0, Math.ceil(cw * DPR)), Math.max(0, Math.ceil(ch * DPR)));
      g.bindTexture(g.TEXTURE_2D, tex);
      g.uniform4f(photo.u('uRect'), t.x, t.y, t.w, t.h);
      g.uniform4f(photo.u('uMedia'), t.x, t.y, t.w, t.h);
      g.uniform2f(photo.u('uImg'), t.w, t.h);
      g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
    }
    g.disable(g.SCISSOR_TEST);
    g.disable(g.BLEND);
    // 2. the picture through the lens
    g.bindFramebuffer(g.FRAMEBUFFER, null);
    g.viewport(0, 0, PW, PH);
    g.useProgram(lens.p);
    g.bindTexture(g.TEXTURE_2D, screen);
    g.uniform1i(lens.u('uTexture'), 0);
    g.uniform4f(lens.u('uRect'), 0, 0, W, H);
    g.uniform2f(lens.u('uRes'), W, H);
    g.uniform2f(lens.u('uPointer'), f.pointer[0], f.pointer[1]);
    g.uniform1f(lens.u('uRadius'), f.radius);
    g.uniform1f(lens.u('uStrength'), f.strength);
    g.uniform1f(lens.u('uCurveX'), f.curveX);
    g.uniform1f(lens.u('uCurveEdge'), 90);
    const p = f.pulse;
    g.uniform2f(lens.u('uPulse'), p ? p.x : 0, p ? p.y : 0);
    g.uniform1f(lens.u('uPulseRadius'), p ? p.radius : 0);
    g.uniform1f(lens.u('uPulseWidth'), p ? p.width : 0);
    g.uniform1f(lens.u('uPulseAmplitude'), p ? p.amplitude : 0);
    g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
  }

  function destroy() {
    textures.forEach((t) => t && gl!.deleteTexture(t.t));
    words.forEach((t) => gl!.deleteTexture(t));
    if (screen) gl!.deleteTexture(screen);
    gl!.deleteFramebuffer(fbo);
    gl!.deleteProgram(photo.p);
    gl!.deleteProgram(lens.p);
    // (no loseContext: React may set the page up again on the same canvas, which would get a dying context)
  }

  const dropText = () => { words.forEach((t) => gl!.deleteTexture(t)); words.clear(); };
  return { upload, uploadText, hasText, dropText, resize, render, destroy };
}
