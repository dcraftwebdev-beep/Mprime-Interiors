import React, { useEffect, useRef } from 'react';
import { useRouter } from 'next/router';

/*
 * The third section of home: premotio.com's scroll story, shared by its owner with permission, run as it is from
 * public/story/ with M Prime's words and photos (the copy is rebuilt by a patch over the original files).
 * Its page sits pinned in an iframe for as long as its story lasts here; this page's scroll is the story's scroll:
 * each scroll sets where the story should be and the story's own smooth scroll eases there, exactly as its wheel
 * does on premotio.com. The wheel, keys and links over the story are handed back to this page.
 */

// where the story's last screen ("Kill the (catalogue) look") has passed, in screen heights of its own scroll
const END = 20.35;

// lead: screens of this page's scroll that pass before the story's own begins (the walk on /homev2/ wipes away
// over the story during its last screen, so the story waits at its start until the wipe is done)
export default function HomeShowcase({ lead = 0 }: { lead?: number }) {
  const root = useRef<HTMLElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const router = useRouter();

  useEffect(() => {
    const sec = root.current!;
    const ifr = frame.current!;
    let loaded = false, ready = false, last = -1, raf = 0;
    const end = () => END * innerHeight;
    const size = () => { sec.style.height = `${Math.round(end() + innerHeight * (1 + lead))}px`; };
    size();

    const post = (now = false) => {
      raf = 0;
      if (!ready || !ifr.contentWindow) return;
      const y = Math.round(Math.min(end(), Math.max(0, -sec.getBoundingClientRect().top - lead * innerHeight)));
      if (y === last && !now) return;
      // a jump of more than two screens (a link, the film's own jump) lands at once, as a jump does there
      const jump = now || Math.abs(y - last) > innerHeight * 2;
      last = y;
      ifr.contentWindow.postMessage({ mprime: 'story', y, now: jump }, location.origin);
    };
    const onScroll = () => {
      const r = sec.getBoundingClientRect();
      if (!loaded && r.top < innerHeight * 2.5 && r.bottom > -innerHeight) { loaded = true; ifr.src = '/story/'; }
      if (!raf) raf = requestAnimationFrame(() => post());
    };
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== location.origin || e.source !== ifr.contentWindow || !e.data || e.data.mprime !== 'story') return;
      const d = e.data;
      if (d.ready) { ready = true; last = -1; post(true); }
      if (typeof d.wheel === 'number') window.scrollBy(0, d.wheel);
      if (typeof d.key === 'string') {
        const steps: Record<string, number> = { ArrowDown: 80, ArrowUp: -80, PageDown: innerHeight * 0.9, PageUp: -innerHeight * 0.9, ' ': innerHeight * 0.9 };
        if (steps[d.key]) window.scrollBy(0, steps[d.key]);
      }
      if (typeof d.go === 'string') {
        if (/^https?:/.test(d.go)) window.open(d.go, '_blank', 'noopener');
        else router.push(d.go);
      }
    };
    const onResize = () => { size(); last = -1; post(true); };

    // a phone's finger scrolls this page, not the story inside
    if (matchMedia('(pointer: coarse)').matches) ifr.style.pointerEvents = 'none';
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onResize);
    addEventListener('message', onMessage);
    onScroll();
    return () => {
      removeEventListener('scroll', onScroll);
      removeEventListener('resize', onResize);
      removeEventListener('message', onMessage);
      cancelAnimationFrame(raf);
    };
  }, [router, lead]);

  return (
    <section ref={root} className="ps" aria-label="Designed already, now make it home">
      <div className="ps-stick">
        <iframe ref={frame} className="ps-frame" title="Designed already, now make it home" tabIndex={-1} />
      </div>
      <style jsx global>{`
        .ps { position: relative; z-index: 1; height: 2135vh; background: #efded9; }
        .ps-stick { position: sticky; top: 0; height: 100vh; overflow: hidden; background: #efded9; }
        .ps-frame { display: block; width: 100%; height: 100%; border: 0; background: #efded9; }
      `}</style>
    </section>
  );
}
