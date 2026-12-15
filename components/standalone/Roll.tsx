import React, { useEffect, useRef } from 'react';

/*
 * The site's button hover (as on the home page's round buttons, HomeResidence .sb, itself the 3D site's .js-btn) for
 * any button that keeps its own look: put data-roll on the button and its label in <Roll>. On hover a fill of the
 * label's colour sweeps up from the bottom, the label drops away and comes back from the top in the button's ground
 * colour, and an arrow in it slides out to the right and in from the left.
 */

// the first colour that can be seen: the button's own ground, or else the nearest ground behind it
const solid = (c: string) => { const m = /rgba?\(([^)]+)\)/.exec(c); if (!m) return false; const p = m[1].split(','); return p.length < 4 || parseFloat(p[3]) > 0.5; };
const ground = (el: HTMLElement | null) => {
  for (let n = el; n; n = n.parentElement) { const bg = getComputedStyle(n).backgroundColor; if (solid(bg)) return bg.replace(/rgba\(([^,]+),([^,]+),([^,]+),[^)]+\)/, 'rgb($1,$2,$3)'); }
  return '#fff';
};

export default function Roll({ children }: { children: React.ReactNode }) {
  const fill = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const btn = fill.current?.parentElement;
    if (!btn) return;
    const paint = () => { btn.style.setProperty('--mr-fill', getComputedStyle(btn).color); btn.style.setProperty('--mr-ht', ground(btn)); };
    paint();
    // read again on the first hover, in case the page's colours settled after it mounted
    btn.addEventListener('pointerenter', paint, { once: true });
    return () => btn.removeEventListener('pointerenter', paint);
  }, []);
  return (
    <>
      <span ref={fill} className="mr-fill" aria-hidden="true" />
      <span className="mr-roll">
        <span className="mr-main">{children}</span>
        <span className="mr-clone" aria-hidden="true">{children}</span>
      </span>
      <style jsx global>{`
        [data-roll] { position: relative; overflow: hidden; isolation: isolate; -webkit-mask-image: -webkit-radial-gradient(white, black); }
        .mr-fill { position: absolute; inset: -1px; z-index: 0; background: var(--mr-fill, currentColor); border-radius: inherit; transform: translateY(120%); transition: transform 0.6s cubic-bezier(0.87, 0, 0.13, 1); pointer-events: none; }
        .mr-roll { position: relative; z-index: 1; display: inline-grid; overflow: hidden; vertical-align: middle; gap: inherit; }
        .mr-main, .mr-clone { grid-area: 1 / 1; display: inline-flex; align-items: center; justify-content: inherit; gap: inherit; transition: transform 0.6s cubic-bezier(0.87, 0, 0.13, 1); }
        .mr-clone { color: var(--mr-ht, #fff); transform: translateY(-120%); transition-duration: 0.8s; }
        .mr-main svg, .mr-clone svg { transition: transform 0.8s cubic-bezier(0.87, 0, 0.13, 1); }
        .mr-clone svg { transform: translateX(-1.8em); }
        @media (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) {
          [data-roll]:not([disabled]):hover .mr-fill, [data-roll]:focus-visible .mr-fill { transform: translateY(0); }
          [data-roll]:not([disabled]):hover .mr-main, [data-roll]:focus-visible .mr-main { transform: translateY(250%); }
          [data-roll]:not([disabled]):hover .mr-main svg { transform: translateX(200%); }
          [data-roll]:not([disabled]):hover .mr-clone, [data-roll]:focus-visible .mr-clone { transform: translateY(0); }
          [data-roll]:not([disabled]):hover .mr-clone svg { transform: translateX(0); }
        }
      `}</style>
    </>
  );
}
