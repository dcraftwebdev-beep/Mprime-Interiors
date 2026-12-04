/**
 * The reference site's water lens, for pages drawn as plain HTML (the About page): when the pointer moves fast, a soft
 * 520px spot around it pulls the page in toward it, like a drop of water, and settles as the pointer slows. Same numbers
 * as the home page's WebGL lens (components/home/stripGL.ts): strength .14 at full speed, speed = 2000px/s cubed.
 *
 * Each element passed in gets its own SVG displacement filter while the lens is over it, and none the rest of the time,
 * so the page stays crisp and cheap at rest.
 */
const R = 520, EXT = 1.5;

function lensMap() {
  const S = 256;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d')!;
  const img = g.createImageData(S, S);
  const peak = 0.5 * Math.exp(-0.5);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const u = (((x + 0.5) / S) * 2 - 1) * EXT, v = (((y + 0.5) / S) * 2 - 1) * EXT;
      const sp = Math.exp(-2 * (u * u + v * v));
      const k = (y * S + x) * 4;
      img.data[k] = Math.round(255 * (0.5 + (0.5 * u * sp) / peak));
      img.data[k + 1] = Math.round(255 * (0.5 + (0.5 * v * sp) / peak));
      img.data[k + 2] = 128;
      img.data[k + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  return c.toDataURL();
}

export function attachDomLens(targets: () => HTMLElement[]) {
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return () => {};
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('width', '0');
  svg.setAttribute('height', '0');
  svg.style.position = 'absolute';
  document.body.appendChild(svg);
  const href = lensMap();
  const ext = R * EXT;

  type F = { id: string; img: SVGFEImageElement; disp: SVGFEDisplacementMapElement };
  const filters = new Map<HTMLElement, F>();
  let n = 0;
  const filterFor = (el: HTMLElement): F => {
    let f = filters.get(el);
    if (f) return f;
    const id = `mp-lens-${n++}`;
    const fe = document.createElementNS(NS, 'filter');
    fe.setAttribute('id', id);
    fe.setAttribute('filterUnits', 'userSpaceOnUse');
    fe.setAttribute('primitiveUnits', 'userSpaceOnUse');
    fe.setAttribute('x', '0'); fe.setAttribute('y', '0'); fe.setAttribute('width', '100%'); fe.setAttribute('height', '100%');
    fe.setAttribute('color-interpolation-filters', 'sRGB');
    fe.innerHTML = '<feFlood flood-color="rgb(128,128,128)" result="n"/>' +
      `<feImage href="${href}" width="${2 * ext}" height="${2 * ext}" preserveAspectRatio="none" result="b"/>` +
      '<feComposite in="b" in2="n" operator="over" result="m"/>' +
      '<feDisplacementMap in="SourceGraphic" in2="m" scale="0" xChannelSelector="R" yChannelSelector="G"/>';
    svg.appendChild(fe);
    f = { id, img: fe.querySelector('feImage') as SVGFEImageElement, disp: fe.querySelector('feDisplacementMap') as SVGFEDisplacementMapElement };
    filters.set(el, f);
    return f;
  };

  let mx = -9999, my = -9999, lmx = 0, lmy = 0, seen = false, pspeed = 0, lens = 0, last = performance.now(), raf = 0;
  const on = new Set<HTMLElement>();
  const onMove = (e: PointerEvent) => { mx = e.clientX; my = e.clientY; if (!seen) { seen = true; lmx = mx; lmy = my; } };
  window.addEventListener('pointermove', onMove, { passive: true });

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const dms = Math.min(now - last, 64);
    last = now;
    const dt = dms / (1000 / 60), sec = dms / 1000;
    const d = seen ? Math.hypot(mx - lmx, my - lmy) : 0;
    pspeed = sec > 0 && sec <= 0.1 ? 0.5 * pspeed + (d / sec) * 0.5 : 0;
    if (pspeed < 1) pspeed = 0;
    lmx = mx; lmy = my;
    const h = Math.pow(Math.min(pspeed / 2000, 1), 3);
    lens += (h - lens) * (1 - Math.pow(0.9, dt));
    if (h === 0 && lens < 0.01) lens = 0;
    const s = 0.14 * lens;
    const live = s > 0.0015;
    const now2 = new Set<HTMLElement>();
    if (live) {
      for (const el of targets()) {
        const r = el.getBoundingClientRect();
        // only what the spot reaches
        if (r.bottom < my - ext || r.top > my + ext || r.right < mx - ext || r.left > mx + ext) continue;
        const f = filterFor(el);
        f.img.setAttribute('x', String(mx - r.left - ext));
        f.img.setAttribute('y', String(my - r.top - ext));
        f.disp.setAttribute('scale', String(-2 * s * 0.5 * Math.exp(-0.5) * R));
        if (!on.has(el)) el.style.filter = `url(#${f.id})`;
        now2.add(el);
      }
    }
    on.forEach((el) => { if (!now2.has(el)) el.style.filter = ''; });
    on.clear();
    now2.forEach((el) => on.add(el));
  };
  raf = requestAnimationFrame(frame);

  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener('pointermove', onMove);
    on.forEach((el) => { el.style.filter = ''; });
    svg.remove();
  };
}
