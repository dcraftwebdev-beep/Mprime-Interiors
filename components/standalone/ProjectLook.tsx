import { useEffect, useRef } from 'react';

/**
 * The project pages' look for the plain React pages (Our Clients, Design your space): the same blush ground with a fine
 * grain, black ink, and the pictures peeling in from a corner as they scroll into view, the way the 3D site's
 * webglPeelEffect brings in the project pictures. The text reveal (text-reveal.js) and the liquid hover
 * (liquid-hover.js) are the site's own scripts, loaded on every page by curtain.js: give a paragraph
 * dom2webgl="c:TextReveal" and a picture (or its wrapper) data-liquid.
 */
export const PROJECT_BG = '#efded9';
export const PROJECT_INK = '#000000';

const GRAIN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .2 0 0 0 0 .15 0 0 0 0 .14 0 0 0 .11 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

/** the ground: a fixed layer behind the page */
export function ProjectGround() {
  return (
    <>
      <div aria-hidden="true" style={{ position: 'fixed', inset: 0, zIndex: -1, background: GRAIN + ', ' + PROJECT_BG }} />
      <style jsx global>{`
        [data-peel] {
          clip-path: polygon(0% 100%, 0% 100%, 0% 100%, 0% 100%);
          transform: translate3d(0, 70px, 0) rotate(1.2deg);
          transform-origin: 0% 100%;
        }
        [data-peel] img {
          transform: scale(1.22);
          transform-origin: 0% 100%;
        }
        [data-peel].is-peeled {
          clip-path: polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%);
          transform: none;
          transition: clip-path 1.5s cubic-bezier(0.65, 0, 0.2, 1), transform 1.5s cubic-bezier(0.22, 1, 0.36, 1);
        }
        [data-peel].is-peeled img {
          transform: none;
          transition: transform 2s cubic-bezier(0.22, 1, 0.36, 1);
        }
        [data-peel].is-done,
        [data-peel].is-done img {
          clip-path: none;
          transform: none;
          transition: none;
        }
        @media (prefers-reduced-motion: reduce) {
          [data-peel],
          [data-peel] img {
            clip-path: none;
            transform: none;
          }
        }
      `}</style>
    </>
  );
}

/**
 * A title line whose letters rise one by one from under the line, as the project pages' WebGL titles do (each glyph
 * moves up one line height over 0.9 s, 0.03 s apart, power4.out). Starts when the line scrolls into view; `delay`
 * (seconds) offsets it, so a second line can follow the first.
 */
export function RiseText({ text, className, delay = 0 }: { text: string; className?: string; delay?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el.classList.add('rise-in');
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          el.classList.add('rise-in');
          io.disconnect();
        }
      },
      { rootMargin: '0px 0px -8% 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  let n = 0;
  return (
    <span ref={ref} className={'rise' + (className ? ' ' + className : '')} aria-label={text}>
      {text.split(' ').map((word, w) => (
        <span key={w} className="rise-word" aria-hidden="true">
          {Array.from(word).map((ch, c) => (
            <span key={c} className="rise-ch" style={{ animationDelay: (delay + n++ * 0.03).toFixed(2) + 's' }}>
              {ch}
            </span>
          ))}
          {w < text.split(' ').length - 1 ? ' ' : null}
        </span>
      ))}
      <style jsx global>{`
        .rise {
          display: block;
          overflow: hidden;
          /* room for descenders and the italic overhang inside the mask */
          padding: 0.06em 0.08em 0.1em 0;
          margin: -0.06em -0.08em -0.1em 0;
        }
        .rise-word {
          display: inline-block;
          white-space: pre;
        }
        .rise-ch {
          display: inline-block;
          transform: translateY(115%);
        }
        .rise.rise-in .rise-ch {
          animation: rise-up 0.9s cubic-bezier(0.165, 0.84, 0.44, 1) both;
        }
        @keyframes rise-up {
          from {
            transform: translateY(115%);
          }
          to {
            transform: none;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .rise-ch {
            transform: none;
          }
          .rise.rise-in .rise-ch {
            animation: none;
          }
        }
      `}</style>
    </span>
  );
}

/** peel in every [data-peel] as it scrolls into view (new ones too) */
export function usePeel() {
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      document.querySelectorAll('[data-peel]').forEach((el) => el.classList.add('is-done'));
      return;
    }
    // measured on scroll rather than with an IntersectionObserver: the folded-up clip-path makes the observer see
    // nothing, so it would never fire
    let raf = 0;
    const check = () => {
      raf = 0;
      const h = window.innerHeight;
      document.querySelectorAll('[data-peel]:not(.is-peeled)').forEach((node) => {
        const el = node as HTMLElement;
        const r = el.getBoundingClientRect();
        if (r.top < h * 0.9 && r.bottom > 0 && r.width > 0) {
          el.classList.add('is-peeled');
          // once in, the picture is plain again (so the divider and the hover work on it as usual)
          setTimeout(() => el.classList.add('is-done'), 2100);
        }
      });
    };
    const queue = () => {
      if (!raf) raf = requestAnimationFrame(check);
    };
    queue();
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    const mo = new MutationObserver(queue);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', queue);
      window.removeEventListener('resize', queue);
      mo.disconnect();
    };
  }, []);
}
