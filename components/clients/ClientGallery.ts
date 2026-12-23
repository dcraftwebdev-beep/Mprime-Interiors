import * as THREE from 'three';

/*
 * The Our Clients gallery, built the way shutabug.com builds its Index rotunda (read from its live bundle, Dec 2026).
 *
 * The room is a ring corridor: an outer wall (radius 12) and an inner wall (radius 7.4), 3.6 high, with a dark floor ring
 * between them. You walk round the corridor at radius 9.7, eye height 1.55, looking ahead along the curve. The outer wall
 * carries each group's plaque and then its first five projects; projects six to eight hang on the inner wall, facing out,
 * opposite every other outer slot. Each piece sits in a soft pool of lamp light, with a second pool on the floor in front.
 *
 * Only 15 hanging places exist. Every frame they are moved to the 15 slots round you (3 behind, 11 ahead) and given the
 * picture that belongs in that slot, so the walk goes round and round for ever.
 *
 *   scroll, drag, arrow keys  walk (a slow drift carries on by itself)
 *   click a piece             step up to it; click it again to open it; Escape, a click away or walking on steps back
 *
 * On arrival the camera starts near the middle of the room and sweeps out to the corridor over five seconds.
 * The page (GalleryClientsPage.tsx) owns the words and buttons and listens through the callbacks.
 */

export type GalleryItem = { image: string; ratio: number; client: string; title: string; group: string; city: string; link: string; about?: string };
export type GalleryGroup = { name: string; title: string; count: number; items: GalleryItem[] };
export type TipKind = 'look' | 'open' | 'open-group' | null;

type Callbacks = {
  /** the scene can fade in (the intro sweep starts) */
  onShown?: () => void;
  /** the sweep is nearly done: show the words and buttons */
  onLanding?: () => void;
  /** the group you are walking past changed */
  onGroup?: (index: number) => void;
  /** you stepped up to a piece (true) or back (false) */
  onFace?: (facing: boolean) => void;
  /** what the pointer tip should say */
  onTip?: (kind: TipKind) => void;
  onOpen?: (item: GalleryItem) => void;
  onLook?: (item: GalleryItem) => void;
  onOpenGroup?: (index: number) => void;
};

type Outer = { kind: 'plaque' } | { kind: 'print'; print: GalleryItem };
type Place = { group: number; outer: Outer; inner: GalleryItem | null };

/** the room in the project pages' blush (PROJECT_BG #efded9); LIGHT_ROOM is shutabug's own light theme, DARK_ROOM its dark one */
export const BLUSH_ROOM = { bg: '#efded9', floor: '#d6a17c', inner: '#f1cfc5', lamp: 0.26, outer: '#f4d6cd', pool: 0.1 };
// (the walls are a soft blush limewash and the oak a warm honey, so the corridor sits in the page's own colour)
export const LIGHT_ROOM = { bg: '#f0efeb', floor: '#d3d1cb', inner: '#f4f3ef', lamp: 0.22, outer: '#fbfaf7', pool: 0.05 };
export const DARK_ROOM = { bg: '#11151f', floor: '#2a2a2e', inner: '#e2e0da', lamp: 0.55, outer: '#e9e7e1', pool: 0.16 };
export type Room = typeof LIGHT_ROOM;

const STEP = 2.5 / 12; // angle between hanging places
const INNER_MAX_W = STEP * 14.8 - 0.7;
const LABEL_H = 0.27; // the caption under a picture, in metres; it spans the picture's width
const LABEL_PPM = 720; // caption pixels per metre, sharp enough to read close up
const WALK_R = 9.7;
const OUTER_R = 12;
const INNER_R = 7.4;
const SLOTS = 15;

/** how wide a piece hangs, in metres: outer pieces are 1.45 m high, inner ones as high as their slot allows */
const outerHangWidth = (r: number) => 1.45 * ratioOf(r);
const innerHangHeight = (r: number) => Math.min(1.305, INNER_MAX_W / ratioOf(r));
const innerHangWidth = (r: number) => innerHangHeight(r) * ratioOf(r);

const mod = (n: number, m: number) => ((n % m) + m) % m;
const ratioOf = (r: number) => Math.min(1.5, Math.max(0.55, r || 5 / 7));

const SERIF = '"Cormorant Garamond", Georgia, serif';
const SANS = '"Hanken Grotesk", Helvetica, Arial, sans-serif';

function canvasTexture(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, srgb = true) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  if (g) draw(g);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** a small seeded random, so the walls look the same on every visit */
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** fine speckle over the whole canvas, as the sand in plaster or the pores in wood */
function grain(g: CanvasRenderingContext2D, w: number, h: number, amount: number, rnd: () => number) {
  const img = g.getImageData(0, 0, w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (rnd() - 0.5) * amount;
    d[i] += n;
    d[i + 1] += n;
    d[i + 2] += n;
  }
  g.putImageData(img, 0, 0);
}

/**
 * A limewashed plaster wall, 4 m wide and the full 3.6 m high, drawn near white so the room colour tints it:
 * cloudy trowel marks, sand grain, a shadow under the ceiling, and a painted skirting board at the foot.
 * It tiles seamlessly around the ring.
 */
function plasterTexture(seed: number) {
  const W = 1024;
  const H = 1024;
  const px = H / 3.6; // pixels per metre, up the wall
  const t = canvasTexture(W, H, (g) => {
    const rnd = seeded(seed);
    g.fillStyle = '#f4f1ef';
    g.fillRect(0, 0, W, H);
    // cloudy limewash: soft light and dark blots at three sizes, drawn three times across so the edges meet
    const blot = (x: number, y: number, r: number, dark: boolean, a: number) => {
      for (const ox of [-W, 0, W]) {
        const gr = g.createRadialGradient(x + ox, y, 0, x + ox, y, r);
        const c = dark ? '96,78,70' : '255,255,255';
        gr.addColorStop(0, `rgba(${c},${a})`);
        gr.addColorStop(1, `rgba(${c},0)`);
        g.fillStyle = gr;
        g.fillRect(x + ox - r, y - r, r * 2, r * 2);
      }
    };
    for (const [n, r0, r1, a] of [
      [70, 140, 320, 0.035],
      [220, 40, 120, 0.028],
      [500, 8, 34, 0.022],
    ] as const) {
      for (let i = 0; i < n; i++) blot(rnd() * W, rnd() * H, r0 + rnd() * (r1 - r0), rnd() < 0.45, a * (0.5 + rnd()));
    }
    // long sweeping brush marks, the way limewash is laid on
    g.lineCap = 'round';
    for (let i = 0; i < 90; i++) {
      const x = rnd() * W;
      const y = rnd() * H;
      const len = 80 + rnd() * 220;
      const ang = -0.6 + rnd() * 1.2 + (rnd() < 0.5 ? 0 : Math.PI / 2);
      g.strokeStyle = rnd() < 0.5 ? 'rgba(96,78,70,0.01)' : 'rgba(255,255,255,0.045)';
      g.lineWidth = 14 + rnd() * 26;
      for (const ox of [-W, 0, W]) {
        g.beginPath();
        g.moveTo(x + ox, y);
        g.quadraticCurveTo(x + ox + Math.cos(ang) * len * 0.5 + 20, y + Math.sin(ang) * len * 0.5 - 20, x + ox + Math.cos(ang) * len, y + Math.sin(ang) * len);
        g.stroke();
      }
    }
    grain(g, W, H, 10, rnd);

    // light falls off up the wall into the ceiling shadow, and gathers a little dirt low down
    const top = g.createLinearGradient(0, 0, 0, H * 0.32);
    top.addColorStop(0, 'rgba(70,52,46,0.2)');
    top.addColorStop(1, 'rgba(70,52,46,0)');
    g.fillStyle = top;
    g.fillRect(0, 0, W, H * 0.32);
    g.fillStyle = 'rgba(40,30,26,0.35)'; // shadow gap where wall meets ceiling
    g.fillRect(0, 0, W, 5);

    // the skirting board: 14 cm, painted a shade deeper, a lit top edge and a shadow on the wall above
    const sk = Math.round(0.14 * px);
    const y0 = H - sk;
    const above = g.createLinearGradient(0, y0 - 26, 0, y0);
    above.addColorStop(0, 'rgba(70,52,46,0)');
    above.addColorStop(1, 'rgba(70,52,46,0.16)');
    g.fillStyle = above;
    g.fillRect(0, y0 - 26, W, 26);
    const board = g.createLinearGradient(0, y0, 0, H);
    board.addColorStop(0, '#ebe4e0');
    board.addColorStop(0.18, '#e2d9d4');
    board.addColorStop(1, '#d6ccc6');
    g.fillStyle = board;
    g.fillRect(0, y0, W, sk);
    g.fillStyle = 'rgba(255,255,255,0.75)';
    g.fillRect(0, y0, W, 2);
    g.fillStyle = 'rgba(70,52,46,0.18)';
    g.fillRect(0, y0 + 9, W, 1);
    g.fillStyle = 'rgba(30,22,20,0.4)'; // where the board meets the floor
    g.fillRect(0, H - 3, W, 3);
  });
  t.wrapS = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

/**
 * Whitewashed oak boards, 3 m square, drawn in greys so the room's floor colour gives the wood its tone:
 * 18 cm boards in random lengths with staggered end joints, wavy grain, the odd knot, and a fine seam between.
 */
function oakTexture(seed: number) {
  const S = 1024;
  const boards = 16;
  const bw = S / boards;
  const t = canvasTexture(S, S, (g) => {
    const rnd = seeded(seed);
    g.fillStyle = '#e9e9e9';
    g.fillRect(0, 0, S, S);
    for (let b = 0; b < boards; b++) {
      const x = b * bw;
      // each board is cut into lengths; the joints wrap round the top and bottom so the tile meets itself
      let y = rnd() * S;
      const ends: number[] = [];
      let run = 0;
      while (run < S) {
        ends.push(y + run);
        run += 300 + rnd() * 520;
      }
      for (let k = 0; k < ends.length; k++) {
        const from = ends[k];
        const to = k + 1 < ends.length ? ends[k + 1] : ends[0] + S;
        const tone = 205 + rnd() * 40;
        for (const oy of [-S, 0]) {
          const a = from + oy;
          const len = to - from;
          g.fillStyle = `rgb(${tone},${tone},${tone})`;
          g.fillRect(x, a, bw, len);
          // grain: long wavy lines along the board
          g.save();
          g.beginPath();
          g.rect(x, a, bw, len);
          g.clip();
          const lines = 9 + Math.floor(rnd() * 8);
          for (let l = 0; l < lines; l++) {
            const gx = x + rnd() * bw;
            const amp = 1 + rnd() * 4;
            const freq = 0.004 + rnd() * 0.01;
            const ph = rnd() * 6.28;
            g.strokeStyle = `rgba(60,48,40,${0.05 + rnd() * 0.09})`;
            g.lineWidth = 0.6 + rnd() * 1.6;
            g.beginPath();
            for (let yy = a; yy <= a + len; yy += 8) g.lineTo(gx + Math.sin(yy * freq + ph) * amp, yy);
            g.stroke();
          }
          if (rnd() < 0.18) {
            // a small knot with grain bending round it
            const kx = x + bw * (0.25 + rnd() * 0.5);
            const ky = a + len * (0.2 + rnd() * 0.6);
            const kr = g.createRadialGradient(kx, ky, 0, kx, ky, 7 + rnd() * 5);
            kr.addColorStop(0, 'rgba(70,52,40,0.45)');
            kr.addColorStop(1, 'rgba(70,52,40,0)');
            g.fillStyle = kr;
            g.beginPath();
            g.ellipse(kx, ky, 8, 14, 0, 0, Math.PI * 2);
            g.fill();
          }
          g.restore();
          // the end joint
          g.fillStyle = 'rgba(40,30,24,0.32)';
          g.fillRect(x, a, bw, 2);
        }
      }
      // the long seam between boards, with a lit edge beside it
      g.fillStyle = 'rgba(40,30,24,0.38)';
      g.fillRect(x, 0, 2, S);
      g.fillStyle = 'rgba(255,255,255,0.22)';
      g.fillRect(x + 2, 0, 1, S);
    }
    grain(g, S, S, 10, rnd);
  });
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 16;
  return t;
}

/** the Projects page arrow (the same path as the page's Arrow icon), 20 units square */
const ARROW = typeof Path2D === 'undefined' ? null : new Path2D('M.4 2.6l13.8 13.8H1.5v3.2h18.1V1.5h-3.2v12.7L2.6.4.4 2.6z');

/**
 * The caption under each piece, drawn as the Projects page draws its cards: no card, straight on the wall,
 * the client's name in sans, the category and place in grey beneath, a small arrow at the right
 * and a thin line across the full width of the picture.
 */
function labelTexture(client: string, meta: string, widthM: number) {
  const w = Math.round(widthM * LABEL_PPM);
  const h = Math.round(LABEL_H * LABEL_PPM);
  const m = (v: number) => v * LABEL_PPM; // metres to pixels
  const t = canvasTexture(w, h, (g) => {
    g.clearRect(0, 0, w, h);
    g.textBaseline = 'alphabetic';
    const arrowS = m(0.05);
    const fit = (s: string, room: number) => {
      let x = s;
      while (x.length > 1 && g.measureText(x).width > room) x = x.slice(0, -1);
      return x === s ? x : `${x.trimEnd()}…`;
    };
    g.fillStyle = '#111111';
    g.font = `500 ${m(0.092)}px ${SANS}`;
    if (client) g.fillText(fit(client, w - arrowS * 2), 0, m(0.1));
    g.fillStyle = 'rgba(17,17,17,0.62)';
    g.font = `400 ${m(0.066)}px ${SANS}`;
    g.fillText(fit(meta, w - arrowS * 2), 0, m(0.19));
    // the arrow sits at the right, just above the line
    if (ARROW) {
      g.save();
      g.translate(w - arrowS - m(0.004), m(0.235) - arrowS);
      g.scale(arrowS / 20, arrowS / 20);
      g.fillStyle = '#111111';
      g.fill(ARROW);
      g.restore();
    }
    g.fillStyle = 'rgba(17,17,17,0.85)';
    g.fillRect(0, m(0.258), w, Math.max(2, m(0.004)));
  });
  t.anisotropy = 8;
  return t;
}

/** a group's plaque: its name in capitals, and how many projects it holds */
function plaqueTexture(title: string, note: string) {
  return canvasTexture(512, 640, (g) => {
    // the two-part title of the project pages: a serif italic line with a slash, then sans capitals
    g.fillStyle = '#f8efec';
    g.fillRect(0, 0, 512, 640);
    g.fillStyle = '#000000';
    g.textBaseline = 'top';
    const fitSize = (text: string, font: (px: number) => string, start: number) => {
      let px = start;
      g.font = font(px);
      while (px > 30 && g.measureText(text).width > 420) g.font = font((px -= 2));
      return px;
    };
    const a = title.toUpperCase() + '/';
    const pa = fitSize(a, (px) => `italic 400 ${px}px ${SERIF}`, 78);
    g.fillText(a, 46, 70);

    const pb = fitSize('CLIENTS', (px) => `400 ${px}px ${SANS}`, 72);
    g.fillText('CLIENTS', 46, 70 + pa * 0.98);

    // which way the group's clients hang: they follow the plaque along the walk, to its left on the wall
    const y = 70 + pa * 0.98 + pb + 78;
    g.strokeStyle = '#000000';
    g.lineWidth = 5;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(48 + 190, y);
    g.lineTo(48, y);
    g.moveTo(48 + 30, y - 28);
    g.lineTo(48, y);
    g.lineTo(48 + 30, y + 28);
    g.stroke();
    g.font = `500 34px ${SANS}`;
    g.textBaseline = 'middle';
    g.fillText('THIS WAY', 48 + 214, y + 2);
    g.textBaseline = 'top';

    g.font = `500 22px ${SANS}`;
    g.globalAlpha = 0.58;
    g.fillText(note.toUpperCase(), 48, 640 - 60 - 22);
  });
}

let glowMap: THREE.Texture | null = null;
/** the soft round lamp glow, added on top of the wall */
function lampMaterial(color: string, opacity: number) {
  if (!glowMap) {
    glowMap = canvasTexture(256, 256, (g) => {
      const r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
      r.addColorStop(0, 'rgba(255,255,255,1)');
      r.addColorStop(0.35, 'rgba(255,255,255,0.55)');
      r.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = r;
      g.fillRect(0, 0, 256, 256);
    }, false);
  }
  return new THREE.MeshBasicMaterial({ blending: THREE.AdditiveBlending, color, depthWrite: false, map: glowMap, opacity, toneMapped: false, transparent: true });
}

const basic = (color: string, side: THREE.Side = THREE.FrontSide) => new THREE.MeshBasicMaterial({ color, side, toneMapped: false });

/** fade a material, switching transparency on only while it is see-through */
function setOpacity(m: THREE.Material, v: number, alwaysClear = false) {
  m.opacity = v;
  const t = alwaysClear || v < 1;
  if (m.transparent !== t) {
    m.transparent = t;
    m.needsUpdate = true;
  }
}
function setMap(m: THREE.MeshBasicMaterial, t: THREE.Texture | null) {
  if (m.map !== t) {
    m.map = t;
    m.needsUpdate = true;
  }
}

type Hang = { group: THREE.Group; pic: THREE.Mesh; label: THREE.Mesh; picMat: THREE.MeshBasicMaterial; labelMat: THREE.MeshBasicMaterial };

export class ClientGallery {
  private el: HTMLElement;
  private cb: Callbacks;
  private groups: GalleryGroup[];
  private places: Place[] = [];
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(62, 1, 0.1, 60);
  private clock = new THREE.Clock();
  private reduce: boolean;
  private play: boolean;

  private mats = {
    floor: basic(DARK_ROOM.floor),
    outerWall: basic(DARK_ROOM.outer, THREE.BackSide),
    innerWall: basic(DARK_ROOM.inner, THREE.FrontSide),
    lamp: lampMaterial('#fff1e4', 0.55),
    innerLamp: lampMaterial('#fff1e4', 0.55),
    pool: lampMaterial('#ffe6d2', 0.16),
  };
  private lampFull = 0.55;
  private floor!: THREE.Mesh;
  private outerWall!: THREE.Mesh;
  private innerWall!: THREE.Mesh;
  private outer: Hang[] = [];
  private inner: Hang[] = [];
  /** which place index each hanging slot shows this frame */
  private slotIndex: number[] = [];

  private textures = new Map<string, THREE.Texture>();
  private loader = new THREE.TextureLoader();
  private labels = new Map<string, THREE.Texture>();
  private plaques: THREE.Texture[] = [];

  /** the walk: where you are (at), where you are heading (target), and when you last moved it yourself */
  walk = { at: -0.2, moved: 0, target: -0.2 };
  private intro = { at: 0, from: 0, phase: 'wait' as 'wait' | 'run' | 'done', to: 0 };
  private allLoaded = false;
  private shown = false;
  private landed = false;

  private focus: THREE.Mesh | null = null;
  private focusAt = 0;
  private facing = false;
  private hover: { object: THREE.Mesh; plaque: boolean } | null = null;
  private tip: TipKind = null;
  private groupNow = -1;

  private ptr = new THREE.Vector2(); // -1..1, for the look-round
  private ptrIn = false;
  private ndc = new THREE.Vector2();
  private ray = new THREE.Raycaster();
  private camAt: THREE.Vector3 | null = null;
  private lookAt: THREE.Vector3 | null = null;
  private vWalk = new THREE.Vector3();
  private vAhead = new THREE.Vector3();
  private vCam = new THREE.Vector3();
  private vLook = new THREE.Vector3();
  private vDir = new THREE.Vector3();

  private drag: { id: number; t: number; v: number; x: number; y: number } | null = null;
  private dragged = false;

  private raf = 0;
  private running = true;
  /** WebGL drawn in software (no graphics card): fewer, smaller frames */
  private soft = false;
  private lastDraw = 0;
  /** least time between two frames, in ms (0: every frame) */
  private gap = 0;
  private disposed = false;

  constructor(el: HTMLElement, groups: GalleryGroup[], cb: Callbacks = {}, room: Room = BLUSH_ROOM) {
    this.el = el;
    this.cb = cb;
    this.groups = groups;
    this.reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.play = !this.reduce;

    // plaque, then up to five projects on the outer wall; projects six to eight on the inner wall, every other slot
    groups.forEach((g, gi) => {
      const n = g.items.slice(0, 8);
      const out = n.slice(0, 5);
      const rest = n.slice(5);
      ([{ kind: 'plaque' }, ...out.map((p) => ({ kind: 'print', print: p }))] as Outer[]).forEach((o, k) => {
        this.places.push({ group: gi, outer: o, inner: k % 2 === 0 ? rest[k / 2] ?? null : null });
      });
    });

    // a phone draws at up to 1.5x its pixels (2x and up cost a phone's GPU and battery for no visible gain at this size)
    // and without antialiasing; a computer drawing WebGL in software (no graphics card) draws at half size, 15 frames a second
    const phone = matchMedia('(pointer: coarse)').matches && Math.min(innerWidth, innerHeight) < 768;
    this.renderer = new THREE.WebGLRenderer({ antialias: !phone, powerPreference: 'high-performance' });
    const gl = this.renderer.getContext();
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const gpu = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';
    this.soft = /swiftshader|llvmpipe|software|basic render/i.test(gpu);
    // the slow drift reads the same at 30 frames a second, at half the work for a phone
    this.gap = this.soft ? 66 : phone ? 30 : 0;
    this.renderer.setPixelRatio(this.soft ? 0.5 : Math.min(window.devicePixelRatio || 1, phone ? 1.5 : 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NoToneMapping;
    const c = this.renderer.domElement;
    c.style.display = 'block';
    el.appendChild(c);

    this.camera.position.set(0, 1.55, WALK_R);
    this.build();
    this.setRoom(room);

    // every picture starts loading now; the labels and plaques wait for the page fonts
    for (const p of this.places) {
      if (p.outer.kind === 'print') this.tex(p.outer.print.image);
      if (p.inner) this.tex(p.inner.image);
    }
    const fonts = document.fonts?.ready ?? Promise.resolve();
    fonts.then(() => {
      if (this.disposed) return;
      this.plaques = groups.map((g) => plaqueTexture(g.title, `${g.count} ${g.count === 1 ? 'project' : 'projects'}`));
      for (const p of this.places) {
        const hung: [GalleryItem | null, number][] = [
          [p.outer.kind === 'print' ? p.outer.print : null, outerHangWidth(p.outer.kind === 'print' ? p.outer.print.ratio : 1)],
          [p.inner, innerHangWidth(p.inner?.ratio ?? 1)],
        ];
        for (const [it, wM] of hung) {
          if (it && !this.labels.has(it.link)) this.labels.set(it.link, labelTexture(it.client, `${it.group} Interior · ${it.city}`, wM));
        }
      }
    });

    this.resize();
    this.bind();
    this.loop();
  }

  // ---------- the room ----------
  private build() {
    const m = this.mats;
    // real surfaces: limewash plaster with a skirting board on both walls, whitewashed oak boards underfoot
    // (drawn once by plasterTexture and oakTexture below and saved as pictures: drawing them on every visit took about
    // 1.5 s of a phone's main thread)
    const baked = (name: string, both: boolean, aniso: number) => {
      const t = this.loader.load('/assets/images/clients/' + name + '.webp');
      t.colorSpace = THREE.SRGBColorSpace;
      t.wrapS = THREE.RepeatWrapping;
      if (both) t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = aniso;
      return t;
    };
    const outerPlaster = baked('plaster-outer', false, 8);
    outerPlaster.repeat.set(19, 1); // 2π × 12 m ≈ 75 m of wall, in 4 m tiles
    const innerPlaster = baked('plaster-inner', false, 8);
    innerPlaster.repeat.set(12, 1); // 2π × 7.4 m ≈ 46 m
    const oak = baked('oak-floor', true, 16);
    oak.repeat.set(8, 8); // the floor ring spans 24.4 m, in 3 m tiles
    m.outerWall.map = outerPlaster;
    m.innerWall.map = innerPlaster;
    m.floor.map = oak;
    for (const mt of [m.outerWall, m.innerWall, m.floor]) mt.needsUpdate = true;
    this.floor = new THREE.Mesh(new THREE.RingGeometry(7.2, 12.2, 160), m.floor);
    this.floor.rotation.x = -Math.PI / 2;
    this.outerWall = new THREE.Mesh(new THREE.CylinderGeometry(OUTER_R, OUTER_R, 3.6, 160, 1, true), m.outerWall);
    this.outerWall.position.y = 1.8;
    this.innerWall = new THREE.Mesh(new THREE.CylinderGeometry(INNER_R, INNER_R, 3.6, 120, 1, true), m.innerWall);
    this.innerWall.position.y = 1.8;
    this.scene.add(this.floor, this.outerWall, this.innerWall);

    const unit = new THREE.PlaneGeometry(1, 1);
    const labelGeo = unit; // scaled to each picture's width in placeLabel
    const lampGeo = new THREE.PlaneGeometry(2.5, 3);
    const poolGeo = new THREE.PlaneGeometry(2.6, 2);
    const innerLampGeo = new THREE.PlaneGeometry(2.3, 2.8);

    for (let i = 0; i < SLOTS; i++) {
      // outer wall
      const g = new THREE.Group();
      const lamp = new THREE.Mesh(lampGeo, m.lamp);
      lamp.position.set(0, 1.8, 0.01);
      const pool = new THREE.Mesh(poolGeo, m.pool);
      pool.position.set(0, 0.02, 1.1);
      pool.rotation.x = -Math.PI / 2;
      const picMat = basic('#ffffff');
      const pic = new THREE.Mesh(unit, picMat);
      pic.position.set(0, 1.6, 0.03);
      pic.userData = { side: 'outer', slot: i };
      const labelMat = basic('#ffffff');
      labelMat.transparent = true;
      const label = new THREE.Mesh(labelGeo, labelMat);
      label.visible = false;
      g.add(lamp, pool, pic, label);
      this.scene.add(g);
      this.outer.push({ group: g, pic, label, picMat, labelMat });

      // inner wall
      const ig = new THREE.Group();
      const ilamp = new THREE.Mesh(innerLampGeo, m.innerLamp);
      ilamp.position.set(0, 1.8, 0.01);
      ilamp.renderOrder = 1;
      const ipicMat = basic('#ffffff');
      const ipic = new THREE.Mesh(unit, ipicMat);
      ipic.position.set(0, 1.6, 0.03);
      ipic.renderOrder = 2;
      ipic.userData = { side: 'inner', slot: i };
      const ilabelMat = basic('#ffffff');
      ilabelMat.transparent = true;
      const ilabel = new THREE.Mesh(labelGeo, ilabelMat);
      ilabel.renderOrder = 2;
      ilabel.visible = false;
      ig.add(ilamp, ipic, ilabel);
      this.scene.add(ig);
      this.inner.push({ group: ig, pic: ipic, label: ilabel, picMat: ipicMat, labelMat: ilabelMat });
    }
  }

  setRoom(r: Room) {
    const m = this.mats;
    this.scene.background = new THREE.Color(r.bg);
    this.scene.fog = new THREE.Fog(r.bg, 8, 24);
    m.floor.color.set(r.floor);
    m.outerWall.color.set(r.outer);
    m.innerWall.color.set(r.inner);
    m.lamp.opacity = r.lamp;
    this.lampFull = r.lamp;
    m.pool.opacity = r.pool;
  }

  private tex(src: string) {
    let t = this.textures.get(src);
    if (!t) {
      t = this.loader.load(src);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      this.textures.set(src, t);
    }
    return t;
  }

  /** put the caption under the piece, as wide as the picture, as the Projects cards do */
  private placeLabel(h: Hang, t: THREE.Texture | null, w: number, ht: number) {
    h.label.visible = !!t;
    h.label.scale.set(w, LABEL_H, 1);
    h.label.position.set(0, 1.6 - ht / 2 - 0.03 - LABEL_H / 2, 0.03);
    setMap(h.labelMat, t);
  }

  // ---------- input ----------
  private bind() {
    const el = this.el;
    // the wheel walks wherever the pointer is (over the caption, buttons, hint too), not just over the canvas
    addEventListener('wheel', this.onWheel, { passive: false });
    el.addEventListener('pointerdown', this.onDown);
    el.addEventListener('pointermove', this.onMove);
    el.addEventListener('pointerup', this.onUp);
    el.addEventListener('pointercancel', this.onCancel);
    el.addEventListener('pointerleave', this.onLeave);
    addEventListener('keydown', this.onKey);
    addEventListener('resize', this.resize);
    document.addEventListener('visibilitychange', this.onVis);
  }

  private onWheel = (e: WheelEvent) => {
    // in the list view, or inside an open menu or dialog, the wheel scrolls the page as usual
    if (!this.running || this.disposed) return;
    const t = e.target as Element | null;
    if (t?.closest?.('[role="dialog"], [aria-modal="true"], .cgx-list')) return;
    e.preventDefault();
    const d = e.deltaMode === 1 ? (e.deltaY + e.deltaX) * 16 : e.deltaY + e.deltaX;
    this.walk.target += 9e-4 * Math.max(-120, Math.min(120, d));
    this.walk.moved = performance.now();
  };

  private onKey = (e: KeyboardEvent) => {
    if (!this.running) return;
    if (e.key === 'Escape') this.focus = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'ArrowUp') this.walk.target += 2 * STEP;
    if (e.key === 'ArrowLeft') this.walk.target -= 2 * STEP;
    if (e.key.startsWith('Arrow')) this.walk.moved = performance.now();
  };

  private onDown = (e: PointerEvent) => {
    if (this.drag) return;
    this.drag = { id: e.pointerId, t: e.timeStamp, v: 0, x: e.clientX, y: e.clientY };
    this.dragged = false;
  };

  private onMove = (e: PointerEvent) => {
    const r = this.el.getBoundingClientRect();
    this.ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    this.ptrIn = true;
    const d = this.drag;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    const l = Math.abs(dx) >= Math.abs(dy) ? dx : dy;
    if (Math.abs(l) > 3) this.dragged = true;
    this.walk.target -= 0.0022 * l;
    if (Math.abs(l) > 3) this.walk.moved = performance.now();
    const dt = Math.max(1, e.timeStamp - d.t);
    d.v = 0.6 * d.v + (l / dt) * 0.4;
    d.t = e.timeStamp;
    d.x = e.clientX;
    d.y = e.clientY;
  };

  private onUp = (e: PointerEvent) => {
    const d = this.drag;
    if (!d || d.id !== e.pointerId) return;
    this.drag = null;
    // a fling carries on a little after the finger lifts
    if (this.dragged && !(e.timeStamp - d.t > 80)) {
      this.walk.target -= 220 * Math.max(-3, Math.min(3, d.v)) * 0.0022;
      this.walk.moved = performance.now();
    }
    if (!this.dragged && e.target === this.renderer.domElement) this.click();
  };

  private onCancel = () => { this.drag = null; };
  private onLeave = (e: PointerEvent) => {
    if (e.pointerType === 'mouse') this.drag = null;
    this.ptrIn = false;
  };

  /** the first thing under the pointer: a piece, or the room (walls, floor) */
  private pick(): THREE.Mesh | 'room' | null {
    this.ndc.copy(this.ptr);
    this.ray.setFromCamera(this.ndc, this.camera);
    const targets: THREE.Object3D[] = [this.floor, this.outerWall, this.innerWall];
    for (const h of this.outer) targets.push(h.pic);
    for (const h of this.inner) if (h.group.visible) targets.push(h.pic);
    const hit = this.ray.intersectObjects(targets, false)[0];
    if (!hit) return null;
    return hit.object.userData.side ? (hit.object as THREE.Mesh) : 'room';
  }

  private placeOf(mesh: THREE.Mesh) {
    return this.places[mod(this.slotIndex[mesh.userData.slot as number], this.places.length)];
  }

  private click() {
    const hit = this.pick();
    if (!hit) return;
    if (hit === 'room') {
      this.focus = null;
      return;
    }
    if (this.focus !== hit) {
      this.focus = hit;
      this.focusAt = performance.now();
      const fp = this.placeOf(hit);
      const item = hit.userData.side === 'inner' ? fp.inner : fp.outer.kind === 'print' ? fp.outer.print : null;
      if (item) this.cb.onLook?.(item); // a likely next click: the page can start loading this project now
      return;
    }
    const p = this.placeOf(hit);
    if (hit.userData.side === 'inner' && p.inner) this.cb.onOpen?.(p.inner);
    else if (p.outer.kind === 'print') this.cb.onOpen?.(p.outer.print);
    else this.cb.onOpenGroup?.(p.group);
  }

  /** walk to the next (1) or previous (-1) group's plaque */
  step(dir: 1 | -1) {
    const P = this.places.length;
    let r = Math.round(this.walk.target / STEP);
    const cur = this.places[mod(r, P)].group;
    if (dir > 0) {
      while (this.places[mod(r, P)].group === cur) r += 1;
    } else {
      while (this.places[mod(r, P)].group === cur) r -= 1;
      const prev = this.places[mod(r, P)].group;
      while (this.places[mod(r - 1, P)].group === prev) r -= 1;
    }
    this.walk.target = r * STEP - 0.3;
    this.walk.moved = performance.now();
  }

  // ---------- the frame ----------
  private loop = () => {
    this.raf = requestAnimationFrame(this.loop);
    if (this.gap && performance.now() - this.lastDraw < this.gap) return;
    this.lastDraw = performance.now();
    const delta = this.clock.getDelta();
    if (!this.running) return;
    this.frame(Math.min(delta, this.soft ? 0.1 : 1 / 30));
    this.renderer.render(this.scene, this.camera);
  };

  private frame(dt: number) {
    const n = this.walk;
    const reduce = this.reduce;
    if (this.focus && n.moved > this.focusAt) this.focus = null;
    const now = performance.now();
    const l = this.intro;

    // the arrival sweep: wait for the pictures (six seconds at most), then five seconds out to the corridor
    if (l.phase === 'wait' && !l.at) {
      l.at = now;
      l.to = n.target;
      l.from = l.to - 5;
    }
    if (l.phase !== 'done' && (reduce || !this.play || n.moved > l.at)) {
      if (!reduce && this.play) n.target = n.at + (n.target - l.to);
      if (l.phase === 'wait') this.show();
      l.phase = 'done';
      this.land();
    }
    if (l.phase === 'wait') {
      n.at = l.from;
      if (this.allLoaded || now - l.at > 6000) {
        l.phase = 'run';
        l.at = now;
        this.show();
      }
    } else if (l.phase === 'run') {
      const e = Math.min(1, (now - l.at) / 5000);
      n.at = l.from + (l.to - l.from) * (1 - (1 - e) ** 3);
      if (e >= 0.8) this.land();
      if (e >= 1) {
        l.phase = 'done';
        n.target = l.to;
      }
    } else {
      if (!this.focus) n.target += reduce ? 0 : 0.03 * dt * 0.25;
      n.at += (n.target - n.at) * Math.min(1, 2.4 * dt);
    }

    // the camera walks the corridor and looks ahead round the curve; the pointer turns the head a little
    const a = n.at;
    const t = this.clock.elapsedTime;
    this.vWalk.set(WALK_R * Math.sin(a), 1.55 + (reduce ? 0 : 0.012 * Math.sin(1.4 * t)), WALK_R * Math.cos(a));
    const c = a + 0.32 + 0.25 * this.ptr.x;
    this.vAhead.set(WALK_R * Math.sin(c), 1.5 + 0.25 * this.ptr.y, WALK_R * Math.cos(c));
    if (this.focus) {
      // stand 2.2 in front of the piece, looking a little below its middle
      this.focus.getWorldPosition(this.vLook);
      this.focus.getWorldDirection(this.vDir);
      this.vCam.copy(this.vLook).addScaledVector(this.vDir, 2.2);
      this.vLook.y -= 0.3;
    } else {
      this.vLook.copy(this.vAhead);
      this.vCam.copy(this.vWalk);
    }
    if (!this.camAt) this.camAt = this.vWalk.clone();
    if (!this.lookAt) this.lookAt = this.vLook.clone();
    if (l.phase === 'wait') {
      const e = WALK_R / Math.sqrt(10);
      const k = Math.atan(3);
      this.camAt.set(Math.sin(a - k) * e, 1.55, Math.cos(a - k) * e);
      this.lookAt.set(Math.sin(c - k) * e, this.vAhead.y, Math.cos(c - k) * e);
    } else {
      const e = l.phase === 'run' ? Math.min(1, (now - l.at) / 5000) : 1;
      const k = Math.min(1, dt * (reduce ? 20 : 1 + (2.8 - 1) * e * e));
      this.camAt.lerp(this.vCam, k);
      this.lookAt.lerp(this.vLook, k);
    }
    this.camera.position.copy(this.camAt);
    this.camera.lookAt(this.lookAt);

    // the inner wall fades away while the camera is inside it (the arrival)
    const u = THREE.MathUtils.smoothstep(Math.hypot(this.camAt.x, this.camAt.z), INNER_R + 0.2, INNER_R + 1.8);
    setOpacity(this.mats.innerWall, u);
    for (const h of this.inner) {
      setOpacity(h.picMat, u);
      setOpacity(h.labelMat, u, true); // the caption has no card, so it always blends onto the wall
    }
    this.mats.innerLamp.opacity = this.lampFull * u;

    // hang the 15 places round where you stand
    let want = 0;
    let have = 0;
    const count = (tx: THREE.Texture | null | undefined) => {
      want += 1;
      if ((tx?.image as HTMLImageElement | undefined)?.width) have += 1;
    };
    const P = this.places.length;
    const base = Math.floor(a / STEP);
    for (let e = -3; e <= 11; e++) {
      const s = e + 3;
      const r = base + e;
      const p = this.places[mod(r, P)];
      const o = r * STEP;
      this.slotIndex[s] = r;

      const oh = this.outer[s];
      oh.group.position.set(11.97 * Math.sin(o), 0, 11.97 * Math.cos(o));
      oh.group.rotation.y = o + Math.PI;
      if (p.outer.kind === 'plaque') {
        oh.label.visible = false;
        oh.pic.scale.set(1.15, 1.44, 1);
        oh.pic.position.y = 1.55;
        const pt = this.plaques[p.group] ?? null;
        count(pt);
        setMap(oh.picMat, pt);
      } else {
        const ratio = ratioOf(p.outer.print.ratio);
        oh.pic.scale.set(1.45 * ratio, 1.45, 1);
        oh.pic.position.y = 1.6;
        const lt = this.labels.get(p.outer.print.link) ?? null;
        this.placeLabel(oh, lt, 1.45 * ratio, 1.45);
        const pt = this.tex(p.outer.print.image);
        count(pt);
        count(lt);
        setMap(oh.picMat, pt);
      }

      const ih = this.inner[s];
      ih.group.visible = !!p.inner;
      if (p.inner) {
        const e2 = o + 0.04;
        ih.group.position.set(Math.sin(e2) * (INNER_R + 0.03), 0, Math.cos(e2) * (INNER_R + 0.03));
        ih.group.rotation.y = e2;
        const ratio = ratioOf(p.inner.ratio);
        const hgt = Math.min(1.305, INNER_MAX_W / ratio);
        ih.pic.scale.set(hgt * ratio, hgt, 1);
        const lt = this.labels.get(p.inner.link) ?? null;
        this.placeLabel(ih, lt, hgt * ratio, hgt);
        const pt = this.tex(p.inner.image);
        count(pt);
        count(lt);
        setMap(ih.picMat, pt);
      }
    }
    this.allLoaded = want > 0 && have === want;

    // the group you are walking past, and whether you have stepped up to a piece
    const g = this.places[mod(Math.round((a + 0.25) / STEP), P)].group;
    if (g !== this.groupNow) {
      this.groupNow = g;
      this.cb.onGroup?.(g);
    }
    if (!!this.focus !== this.facing) {
      this.facing = !!this.focus;
      this.cb.onFace?.(this.facing);
    }

    // what the pointer is over
    const hit = this.ptrIn && !(this.drag && this.dragged) ? this.pick() : null;
    if (hit && hit !== 'room') {
      const p = this.placeOf(hit);
      this.hover = { object: hit, plaque: hit.userData.side === 'outer' && p.outer.kind === 'plaque' };
    } else this.hover = null;
    this.renderer.domElement.style.cursor = this.hover ? 'pointer' : '';
    const tip: TipKind = this.hover ? (this.hover.object === this.focus ? (this.hover.plaque ? 'open-group' : 'open') : 'look') : null;
    if (tip !== this.tip) {
      this.tip = tip;
      this.cb.onTip?.(tip);
    }
  }

  private show() {
    if (this.shown) return;
    this.shown = true;
    this.cb.onShown?.();
  }
  private land() {
    if (this.landed) return;
    this.landed = true;
    this.cb.onLanding?.();
  }

  setRunning(on: boolean) {
    this.running = on && !document.hidden;
    this.clock.getDelta();
  }
  private onVis = () => {
    this.running = !document.hidden;
    this.clock.getDelta();
  };

  private resize = () => {
    const w = this.el.clientWidth || innerWidth;
    const h = this.el.clientHeight || innerHeight;
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  };

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    const el = this.el;
    removeEventListener('wheel', this.onWheel);
    el.removeEventListener('pointerdown', this.onDown);
    el.removeEventListener('pointermove', this.onMove);
    el.removeEventListener('pointerup', this.onUp);
    el.removeEventListener('pointercancel', this.onCancel);
    el.removeEventListener('pointerleave', this.onLeave);
    removeEventListener('keydown', this.onKey);
    removeEventListener('resize', this.resize);
    document.removeEventListener('visibilitychange', this.onVis);
    for (const t of this.textures.values()) t.dispose();
    for (const t of this.labels.values()) t.dispose();
    for (const t of this.plaques) t.dispose();
    for (const mt of [this.mats.outerWall, this.mats.innerWall, this.mats.floor]) mt.map?.dispose();
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
      for (const mt of mats) mt.dispose();
    });
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
