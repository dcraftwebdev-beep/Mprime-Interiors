import * as THREE from 'three';
import type { ClientEntry } from './clientData';

/*
 * The Our Clients floor: an endless grid seen from above at an angle, bent away at its edges like the surface of a
 * globe. Every client is a cluster of six pictures (three across, two down) on the grid; clusters repeat forever in a
 * staggered pattern. The floor drifts slowly by itself, can be dragged (with momentum) or scrolled, and the cluster
 * under the cursor lifts a little. All pictures are packed into one texture and drawn as one instanced mesh.
 *
 * Positions are in grid cells: a cell is CW x CH world units; a picture fills one cell minus a hairline gap, so the
 * grid lines show between them.
 */

export const CW = 2.2;
export const CH = 1.65;
const GAP = 0.12; // a small gap between the pictures of one cluster
const CLUSTER_STEP_X = 5; // cells from one cluster to the next along a row (3 pictures + 2 empty)
const CLUSTER_STEP_Y = 4; // cells from one row of clusters to the next (2 pictures + 2 empty)
const ROW_SHIFT = 2; // every other row of clusters is pushed along by this many cells
const BEND = 0.0034; // how quickly the floor falls away from the centre
const LIFT = 0.42; // how far a hovered cluster rises
const ATLAS_COLS = 6;
const CELL_W = 512;
const CELL_H = 384;
const WIN_X = 4; // clusters drawn either side of the centre
const WIN_Y = 5;

export type Quad = [number, number, number, number, number, number, number, number]; // TL, TR, BR, BL in screen px

type Opts = {
  clients: ClientEntry[];
  images: string[];
  onReady?: () => void;
  onHover?: (client: number | null) => void;
  onOpen?: (client: number, key: string) => void;
  onCoords?: (x: number, y: number) => void;
};

const vert = /* glsl */ `
  attribute vec2 aOffset;
  attribute vec2 aCell;
  attribute float aCluster;
  uniform vec2 uPan;
  uniform vec2 uSize;
  uniform float uBend;
  uniform float uHoverId;
  uniform float uHover;
  uniform float uLift;
  uniform float uTime;
  uniform float uIntro;
  uniform vec2 uMouseW;
  varying vec2 vUv;
  varying vec2 vCell;
  varying float vFade;
  varying float vHot;
  varying float vId;
  varying float vShade;
  varying vec2 vW;
  void main() {
    vec2 w = aOffset + position.xy * uSize - uPan;
    float hot = (1.0 - step(0.5, abs(aCluster - uHoverId))) * uHover;
    // hovered cluster: rises, bulges up under the cursor like a soft membrane and ripples outward from it
    vec2 m = uMouseW - uPan;
    float dm = length(w - m);
    float bulge = exp(-dm * dm * 0.22) * 0.55;
    float ripple = sin(dm * 4.2 - uTime * 5.0) * exp(-dm * 0.55) * 0.07;
    float z = -uBend * dot(w, w) + hot * (uLift + bulge + ripple);
    // opening: the floor rises out of the dark from far below, the centre first
    float r = length(w);
    float intro = clamp(uIntro * 1.6 - r * 0.035, 0.0, 1.0);
    intro = 1.0 - pow(1.0 - intro, 3.0);
    z -= (1.0 - intro) * (6.0 + r * 0.4);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(w, z, 1.0);
    vUv = uv;
    vCell = aCell;
    vFade = smoothstep(26.0, 13.0, length(w * vec2(0.85, 1.0))) * intro;
    vHot = hot;
    vId = aCluster;
    // light from above the centre of the view, a touch more on whatever rises
    vShade = 0.78 + 0.22 * smoothstep(22.0, 2.0, r) + hot * (0.1 + bulge * 0.25);
    vW = w - m;
  }
`;

const frag = /* glsl */ `
  precision highp float;
  uniform sampler2D tAtlas;
  uniform vec2 uAtlas;
  uniform vec3 uBg;
  uniform float uSelId;
  uniform float uTime;
  varying vec2 vUv;
  varying vec2 vCell;
  varying float vFade;
  varying float vHot;
  varying float vId;
  varying float vShade;
  varying vec2 vW;
  vec3 at(vec2 uv) {
    vec2 inset = vec2(1.5) / vec2(${CELL_W}.0, ${CELL_H}.0);
    uv = clamp(uv, inset, 1.0 - inset);
    return texture2D(tAtlas, (vCell + vec2(uv.x, 1.0 - uv.y)) / uAtlas).rgb;
  }
  void main() {
    if (abs(vId - uSelId) < 0.5) discard; // the opened cluster is flying in the page above
    vec2 uv = vUv;
    float d = length(vW);
    // liquid: the picture flows in slow waves and rings spread from the cursor
    vec2 dir = d > 0.001 ? vW / d : vec2(0.0);
    float ring = sin(d * 6.0 - uTime * 6.0) * exp(-d * 0.7);
    vec2 flow = vec2(sin(uv.y * 9.0 + uTime * 1.8), cos(uv.x * 7.0 - uTime * 1.5)) * 0.012;
    uv += (flow + dir * ring * 0.022) * vHot;
    // a little colour split in the moving water
    float split = (0.004 + abs(ring) * 0.006) * vHot;
    vec3 c = vec3(at(uv + dir * split).r, at(uv).g, at(uv - dir * split).b);
    c *= vShade;
    // a soft sheen that follows the cursor across the raised pictures
    c += vec3(1.0, 0.95, 0.88) * exp(-d * d * 0.35) * 0.16 * vHot;
    gl_FragColor = vec4(mix(uBg, c, vFade), 1.0);
  }
`;

const lineVert = /* glsl */ `
  uniform vec2 uPan;
  uniform float uBend;
  uniform float uIntro;
  varying vec2 vW;
  varying vec2 vRel;
  void main() {
    vec2 rel = position.xy;
    float z = -uBend * dot(rel, rel) - 0.004;
    float r = length(rel);
    float intro = clamp(uIntro * 1.4 - r * 0.03, 0.0, 1.0);
    intro = 1.0 - pow(1.0 - intro, 3.0);
    z -= (1.0 - intro) * (6.0 + r * 0.4);
    vRel = rel;
    vW = rel + uPan;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(rel, z, 1.0);
  }
`;

const lineFrag = /* glsl */ `
  precision highp float;
  uniform vec3 uBg;
  uniform vec3 uLine;
  uniform vec2 uMouseW;
  uniform vec2 uPan;
  uniform float uTime;
  uniform float uIntro;
  varying vec2 vW;
  varying vec2 vRel;
  void main() {
    vec2 g = vW / vec2(${CW.toFixed(3)}, ${CH.toFixed(3)});
    vec2 d = abs(fract(g - 0.5) - 0.5) / fwidth(g);
    float line = 1.0 - min(min(d.x, d.y), 1.0);
    // small crosses where the lines meet
    float cross = (1.0 - min(d.x, 1.0)) * (1.0 - min(d.y, 1.0));
    vec2 n = abs(fract(g - 0.5) - 0.5);
    float node = smoothstep(0.06, 0.0, max(n.x * 1.0, n.y * 1.33));
    float r = length(vRel * vec2(0.85, 1.0));
    float fade = smoothstep(26.0, 11.0, r) * smoothstep(0.0, 0.6, uIntro);
    // warm glow on the floor under the centre of the view and under the cursor
    float glow = exp(-r * r * 0.004) * 0.05;
    float dm = length(vW - uMouseW);
    float spot = exp(-dm * dm * 0.03);
    // a slow wave of light that sweeps across the grid
    float sweep = smoothstep(0.92, 1.0, sin(r * 0.35 - uTime * 0.9)) * 0.35;
    float a = line * fade * (0.42 + spot * 0.6 + sweep) + (node + cross) * fade * (0.25 + spot * 0.6);
    vec3 col = uBg + vec3(0.11, 0.08, 0.05) * (glow + spot * 0.04) * fade;
    gl_FragColor = vec4(mix(col, uLine * 1.5, clamp(a, 0.0, 1.0)), 1.0);
  }
`;

const loadImage = (src: string) =>
  new Promise<HTMLImageElement | null>((ok) => {
    const i = new Image();
    i.decoding = 'async';
    i.onload = () => ok(i);
    i.onerror = () => ok(null);
    i.src = src;
  });

export class ClientGrid {
  private o: Opts;
  private host: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(34, 1, 0.1, 200);
  private mesh: THREE.InstancedMesh | null = null;
  private lines: THREE.Mesh;
  private mat: THREE.ShaderMaterial | null = null;
  private lineMat: THREE.ShaderMaterial;
  private atlas: THREE.Texture | null = null;
  private cellOf = new Map<string, number>();
  private pan = new THREE.Vector2(3.2, -2.4);
  private vel = new THREE.Vector2();
  private drift = new THREE.Vector2(0.11, -0.07);
  private frozen = false;
  private raf = 0;
  private last = 0;
  private winKey = '';
  private visible: { key: string; c: number; r: number; client: number; id: number }[] = [];
  private hoverId = -1;
  private hoverAmt = 0;
  private pointer = { x: -1, y: -1, down: false, sx: 0, sy: 0, lx: 0, ly: 0, moved: 0, inside: false };
  // colours go to the shaders as raw sRGB values (the output is not converted), so they match the page exactly
  private bg = new THREE.Vector3(0x14 / 255, 0x12 / 255, 0x12 / 255);
  private disposed = false;
  // shared with both shaders: time, the opening (0 below the dark, 1 in place) and the cursor on the floor (world units)
  private uTime = { value: 0 };
  private uIntro = { value: 0 };
  private introOn = false;
  private mouseW = new THREE.Vector2(1e4, 1e4);
  private mouseT = new THREE.Vector2(1e4, 1e4);
  private ray = new THREE.Raycaster();
  private plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  private hitP = new THREE.Vector3();
  private ndc = new THREE.Vector2();

  constructor(host: HTMLElement, opts: Opts) {
    this.o = opts;
    this.host = host;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    // touch devices (tablets, phones): 1.5x looks the same at arm's length and costs about half the GPU work
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, window.matchMedia('(pointer: coarse)').matches ? 1.5 : 2));
    this.renderer.setClearColor(new THREE.Color().setRGB(this.bg.x, this.bg.y, this.bg.z, THREE.LinearSRGBColorSpace), 1);
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    host.appendChild(this.renderer.domElement);
    Object.assign(this.renderer.domElement.style, { display: 'block', width: '100%', height: '100%', touchAction: 'none' });

    

    this.lineMat = new THREE.ShaderMaterial({
      vertexShader: lineVert,
      fragmentShader: lineFrag,
      uniforms: {
        uPan: { value: this.pan },
        uBend: { value: BEND },
        uBg: { value: this.bg },
        uLine: { value: new THREE.Vector3(0x5a / 255, 0x55 / 255, 0x52 / 255) },
        uMouseW: { value: this.mouseW },
        uTime: this.uTime,
        uIntro: this.uIntro,
      },
      extensions: { derivatives: true } as never,
    });
    this.lines = new THREE.Mesh(new THREE.PlaneGeometry(64, 64, 128, 128), this.lineMat);
    this.lines.renderOrder = 0;
    this.scene.add(this.lines);

    this.resize();
    window.addEventListener('resize', this.resize);
    const el = this.renderer.domElement;
    el.addEventListener('pointerdown', this.onDown);
    window.addEventListener('pointermove', this.onMove, { passive: true });
    window.addEventListener('pointerup', this.onUp);
    el.addEventListener('pointerleave', this.onLeave);
    el.addEventListener('wheel', this.onWheel, { passive: false });

    this.buildAtlas().then(() => {
      if (this.disposed) return;
      this.buildMesh();
      this.o.onReady?.();
    });
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  // ---------- pictures ----------
  private async buildAtlas() {
    const imgs = await Promise.all(this.o.images.map(loadImage));
    const rows = Math.ceil(imgs.length / ATLAS_COLS);
    const c = document.createElement('canvas');
    c.width = ATLAS_COLS * CELL_W;
    c.height = rows * CELL_H;
    const x = c.getContext('2d')!;
    x.fillStyle = '#2a2726';
    x.fillRect(0, 0, c.width, c.height);
    imgs.forEach((img, i) => {
      const cx = (i % ATLAS_COLS) * CELL_W;
      const cy = Math.floor(i / ATLAS_COLS) * CELL_H;
      this.cellOf.set(this.o.images[i], i);
      if (!img) return;
      // cover: fill the 4:3 cell, cropping what does not fit
      const s = Math.max(CELL_W / img.naturalWidth, CELL_H / img.naturalHeight);
      const w = img.naturalWidth * s;
      const h = img.naturalHeight * s;
      x.drawImage(img, cx + (CELL_W - w) / 2, cy + (CELL_H - h) / 2, w, h);
    });
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.NoColorSpace; // sampled as stored, shown as stored
    t.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
    t.flipY = false;
    this.atlas = t;
    this.atlasSize = new THREE.Vector2(ATLAS_COLS, rows);
  }
  private atlasSize = new THREE.Vector2(1, 1);

  private buildMesh() {
    const max = (WIN_X * 2 + 1) * (WIN_Y * 2 + 1) * 6;
    const geo = new THREE.PlaneGeometry(1, 1, 16, 12); // fine enough for the hover ripple
    geo.setAttribute('aOffset', new THREE.InstancedBufferAttribute(new Float32Array(max * 2), 2));
    geo.setAttribute('aCell', new THREE.InstancedBufferAttribute(new Float32Array(max * 2), 2));
    geo.setAttribute('aCluster', new THREE.InstancedBufferAttribute(new Float32Array(max), 1));
    this.mat = new THREE.ShaderMaterial({
      vertexShader: vert,
      fragmentShader: frag,
      uniforms: {
        uPan: { value: this.pan },
        uSize: { value: new THREE.Vector2(CW - GAP, CH - GAP) },
        uBend: { value: BEND },
        uHoverId: { value: -1 },
        uHover: { value: 0 },
        uLift: { value: LIFT },
        uSelId: { value: -1 },
        tAtlas: { value: this.atlas },
        uAtlas: { value: this.atlasSize },
        uBg: { value: this.bg },
        uTime: this.uTime,
        uIntro: this.uIntro,
        uMouseW: { value: this.mouseW },
      },
    });
    this.mesh = new THREE.InstancedMesh(geo, this.mat, max);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 1;
    this.scene.add(this.mesh);
    this.winKey = '';
    this.updateWindow(true);
  }

  // ---------- layout ----------
  /** which client sits in cluster (c, r): spread so neighbours differ */
  private clientAt(c: number, r: number) {
    const n = this.o.clients.length;
    return (((c * 7 + r * 11) % n) + n) % n;
  }
  private clusterCell(c: number, r: number) {
    return { x: c * CLUSTER_STEP_X + (((r % 2) + 2) % 2) * ROW_SHIFT, y: r * CLUSTER_STEP_Y };
  }
  /** centre of picture i of cluster (c, r), in world units (y up) */
  private tileCentre(c: number, r: number, i: number) {
    const cell = this.clusterCell(c, r);
    return { x: (cell.x + (i % 3) + 0.5) * CW, y: -(cell.y + Math.floor(i / 3) + 0.5) * CH };
  }

  private updateWindow(force = false) {
    if (!this.mesh) return;
    // the cluster nearest the centre of the view
    const r0 = Math.round(-this.pan.y / (CLUSTER_STEP_Y * CH) - 0.4);
    const c0 = Math.round(this.pan.x / (CLUSTER_STEP_X * CW) - 0.3);
    const key = `${c0},${r0}`;
    if (!force && key === this.winKey) return;
    this.winKey = key;
    const off = this.mesh.geometry.getAttribute('aOffset') as THREE.InstancedBufferAttribute;
    const cell = this.mesh.geometry.getAttribute('aCell') as THREE.InstancedBufferAttribute;
    const clu = this.mesh.geometry.getAttribute('aCluster') as THREE.InstancedBufferAttribute;
    this.visible = [];
    let n = 0;
    let id = 0;
    for (let r = r0 - WIN_Y; r <= r0 + WIN_Y; r++) {
      for (let c = c0 - WIN_X; c <= c0 + WIN_X; c++) {
        const client = this.clientAt(c, r);
        // ids are stable per cluster position, so hover and selection survive a window shift
        id = (((c % 1000) + 1000) % 1000) * 1000 + (((r % 1000) + 1000) % 1000);
        this.visible.push({ key: `${c},${r}`, c, r, client, id });
        const tiles = this.o.clients[client].tiles;
        for (let i = 0; i < 6; i++) {
          const p = this.tileCentre(c, r, i);
          const ci = this.cellOf.get(tiles[i]) ?? 0;
          off.setXY(n, p.x, p.y);
          cell.setXY(n, ci % ATLAS_COLS, Math.floor(ci / ATLAS_COLS));
          clu.setX(n, id);
          n++;
        }
      }
    }
    off.needsUpdate = cell.needsUpdate = clu.needsUpdate = true;
    this.mesh.count = n;
  }

  // ---------- screen positions ----------
  private v3 = new THREE.Vector3();
  /** a world point on the floor (x, y), lifted by `lift`, in screen px */
  private toScreen(wx: number, wy: number, lift = 0): [number, number] {
    const x = wx - this.pan.x;
    const y = wy - this.pan.y;
    this.v3.set(x, y, -BEND * (x * x + y * y) + lift).project(this.camera);
    const w = this.host.clientWidth;
    const h = this.host.clientHeight;
    return [(this.v3.x * 0.5 + 0.5) * w, (-this.v3.y * 0.5 + 0.5) * h];
  }
  private clusterQuad(v: { c: number; r: number; id: number }): Quad {
    const lift = v.id === this.hoverId ? this.hoverAmt * LIFT : 0;
    const a = this.tileCentre(v.c, v.r, 0);
    const b = this.tileCentre(v.c, v.r, 5);
    const x0 = a.x - CW / 2, x1 = b.x + CW / 2, y0 = a.y + CH / 2, y1 = b.y - CH / 2;
    return [...this.toScreen(x0, y0, lift), ...this.toScreen(x1, y0, lift), ...this.toScreen(x1, y1, lift), ...this.toScreen(x0, y1, lift)] as Quad;
  }
  /** the six pictures of a cluster as screen quads (for the flight into the gallery) */
  tileQuads(key: string): Quad[] {
    const v = this.visible.find((q) => q.key === key);
    if (!v) return [];
    const lift = v.id === this.hoverId ? this.hoverAmt * LIFT : 0;
    const hw = (CW - GAP) / 2;
    const hh = (CH - GAP) / 2;
    return Array.from({ length: 6 }, (_, i) => {
      const p = this.tileCentre(v.c, v.r, i);
      return [...this.toScreen(p.x - hw, p.y + hh, lift), ...this.toScreen(p.x + hw, p.y + hh, lift), ...this.toScreen(p.x + hw, p.y - hh, lift), ...this.toScreen(p.x - hw, p.y - hh, lift)] as Quad;
    });
  }
  private hit(px: number, py: number) {
    // nearest first, so a raised cluster wins over the one behind it
    let best: (typeof this.visible)[number] | null = null;
    for (const v of this.visible) {
      const q = this.clusterQuad(v);
      if (inQuad(px, py, q)) {
        if (!best || this.tileCentre(v.c, v.r, 0).y < this.tileCentre(best.c, best.r, 0).y) best = v;
      }
    }
    return best;
  }

  // ---------- input ----------
  private onDown = (e: PointerEvent) => {
    if (this.frozen) return;
    this.pointer.down = true;
    this.pointer.sx = this.pointer.lx = e.clientX;
    this.pointer.sy = this.pointer.ly = e.clientY;
    this.pointer.moved = 0;
    this.vel.set(0, 0);
    this.renderer.domElement.style.cursor = 'grabbing';
  };
  private onMove = (e: PointerEvent) => {
    const r = this.host.getBoundingClientRect();
    this.pointer.x = e.clientX - r.left;
    this.pointer.y = e.clientY - r.top;
    this.pointer.inside = true;
    if (!this.pointer.down || this.frozen) return;
    const dx = e.clientX - this.pointer.lx;
    const dy = e.clientY - this.pointer.ly;
    this.pointer.lx = e.clientX;
    this.pointer.ly = e.clientY;
    this.pointer.moved += Math.abs(dx) + Math.abs(dy);
    // screen pixels to floor units near the centre of the view
    const k = 24 / Math.max(this.host.clientHeight, 1);
    this.pan.x -= dx * k;
    this.pan.y += dy * k * 1.35;
    this.vel.set(-dx * k * 60, dy * k * 1.35 * 60);
  };
  private onUp = () => {
    if (!this.pointer.down) return;
    this.pointer.down = false;
    this.renderer.domElement.style.cursor = '';
    if (this.frozen || this.pointer.moved > 6) return;
    const v = this.hit(this.pointer.x, this.pointer.y);
    if (v) {
      this.vel.set(0, 0);
      this.o.onOpen?.(v.client, v.key);
    }
  };
  private onLeave = () => {
    this.pointer.inside = false;
  };
  private onWheel = (e: WheelEvent) => {
    if (this.frozen) return;
    e.preventDefault();
    const k = 0.012;
    this.vel.x += e.deltaX * k * 6;
    this.vel.y -= e.deltaY * k * 6;
  };

  /** the drawn cluster of a client nearest the centre of the view (to fly back to after switching clients) */
  keyFor(client: number): string | null {
    let best: (typeof this.visible)[number] | null = null;
    let bd = Infinity;
    for (const v of this.visible) {
      if (v.client !== client) continue;
      const p = this.tileCentre(v.c, v.r, 1);
      const d = (p.x - this.pan.x) ** 2 + (p.y - this.pan.y + 2) ** 2;
      if (d < bd) {
        bd = d;
        best = v;
      }
    }
    return best ? best.key : null;
  }

  // ---------- control from the page ----------
  freeze(on: boolean) {
    this.frozen = on;
    if (on) this.vel.set(0, 0);
  }
  /** play the floor rising out of the dark (the end of the opening) */
  reveal() {
    this.introOn = true;
  }
  setSelected(key: string | null) {
    if (!this.mat) return;
    const v = key ? this.visible.find((q) => q.key === key) : null;
    this.mat.uniforms.uSelId.value = v ? v.id : -1;
  }

  // ---------- loop ----------
  private frame = (now: number) => {
    this.raf = requestAnimationFrame(this.frame);
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;

    if (!this.frozen && !this.pointer.down) {
      this.pan.x += (this.vel.x + this.drift.x) * dt;
      this.pan.y += (this.vel.y + this.drift.y) * dt;
      this.vel.multiplyScalar(Math.pow(0.04, dt)); // momentum fades over about a second
    }
    this.updateWindow();
    this.uTime.value = now / 1000;
    if (this.introOn && this.uIntro.value < 1) this.uIntro.value = Math.min(1, this.uIntro.value + dt / 2.4);

    // the cursor on the floor (flat plane, close enough under the gentle bend), eased so the ripples glide
    if (this.pointer.inside) {
      const w = this.host.clientWidth || 1;
      const h = this.host.clientHeight || 1;
      this.ndc.set((this.pointer.x / w) * 2 - 1, -(this.pointer.y / h) * 2 + 1);
      this.ray.setFromCamera(this.ndc, this.camera);
      if (this.ray.ray.intersectPlane(this.plane, this.hitP)) {
        this.mouseT.set(this.hitP.x + this.pan.x, this.hitP.y + this.pan.y);
        if (this.mouseW.x > 9e3) this.mouseW.copy(this.mouseT);
      }
    }
    this.mouseW.lerp(this.mouseT, Math.min(1, dt * 10));

    // hover: the cluster under the cursor lifts
    let hovered: (typeof this.visible)[number] | null = null;
    if (!this.frozen && !this.pointer.down && this.pointer.inside && this.mesh) hovered = this.hit(this.pointer.x, this.pointer.y);
    // a new cluster only takes over once the previous one has sunk back
    const hid = hovered ? hovered.id : -1;
    if (hid !== this.hoverId && (this.hoverId === -1 || this.hoverAmt < 0.03)) {
      this.hoverId = hid;
      this.hoverAmt = 0;
      this.o.onHover?.(hovered ? hovered.client : null);
    }
    const target = hid !== -1 && hid === this.hoverId ? 1 : 0;
    this.hoverAmt += (target - this.hoverAmt) * Math.min(1, dt * 9);
    if (this.mat) {
      this.mat.uniforms.uHoverId.value = this.hoverId;
      this.mat.uniforms.uHover.value = this.hoverAmt;
    }
    this.renderer.domElement.style.cursor = this.pointer.down ? 'grabbing' : hovered && !this.frozen ? 'pointer' : this.frozen ? '' : 'grab';

    this.o.onCoords?.(this.pan.x, this.pan.y);
    this.renderer.render(this.scene, this.camera);
  };

  private resize = () => {
    const w = this.host.clientWidth || window.innerWidth;
    const h = this.host.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    // narrow screens: step back so a cluster still fits across
    const portrait = w / h < 1;
    this.camera.position.set(0, portrait ? -17 : -14.5, portrait ? 20 : 14.5);
    this.camera.lookAt(0, 2.2, 0);
    this.camera.updateProjectionMatrix();
  };

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    window.removeEventListener('resize', this.resize);
    window.removeEventListener('pointermove', this.onMove);
    window.removeEventListener('pointerup', this.onUp);
    const el = this.renderer.domElement;
    el.removeEventListener('pointerdown', this.onDown);
    el.removeEventListener('pointerleave', this.onLeave);
    el.removeEventListener('wheel', this.onWheel);
    this.mesh?.geometry.dispose();
    this.mat?.dispose();
    this.lines.geometry.dispose();
    this.lineMat.dispose();
    this.atlas?.dispose();
    this.renderer.dispose();
    el.remove();
  }
}

/** is (x, y) inside the convex quad TL, TR, BR, BL */
function inQuad(x: number, y: number, q: Quad) {
  let sign = 0;
  for (let i = 0; i < 4; i++) {
    const ax = q[i * 2], ay = q[i * 2 + 1];
    const bx = q[((i + 1) % 4) * 2], by = q[((i + 1) % 4) * 2 + 1];
    const cross = (bx - ax) * (y - ay) - (by - ay) * (x - ax);
    if (cross !== 0) {
      if (sign === 0) sign = Math.sign(cross);
      else if (Math.sign(cross) !== sign) return false;
    }
  }
  return true;
}

/**
 * CSS matrix3d that maps a w x h element (transform-origin 0 0) onto a screen quad (TL, TR, BR, BL): the projective
 * map from the unit square to the quad, scaled to the element's size.
 */
export function quadToMatrix(w: number, h: number, q: Quad): string {
  const [x0, y0, x1, y1, x2, y2, x3, y3] = q;
  const sx = x0 - x1 + x2 - x3;
  const sy = y0 - y1 + y2 - y3;
  let a, b, c, d, e, f, g, hh;
  if (Math.abs(sx) < 1e-6 && Math.abs(sy) < 1e-6) {
    a = x1 - x0; b = x3 - x0; c = x0;
    d = y1 - y0; e = y3 - y0; f = y0;
    g = 0; hh = 0;
  } else {
    const dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2;
    const den = dx1 * dy2 - dx2 * dy1;
    g = (sx * dy2 - dx2 * sy) / den;
    hh = (dx1 * sy - sx * dy1) / den;
    a = x1 - x0 + g * x1; b = x3 - x0 + hh * x3; c = x0;
    d = y1 - y0 + g * y1; e = y3 - y0 + hh * y3; f = y0;
  }
  return `matrix3d(${a / w},${d / w},0,${g / w},${b / h},${e / h},0,${hh / h},0,0,1,0,${c},${f},0,1)`;
}
