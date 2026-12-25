import { useEffect, type ComponentType } from 'react';
import { createRoot, type Root } from 'react-dom/client';

/**
 * The site's React pages About, Our Clients and Design Your Space (/about/, /clients/, /design-your-space/) are pages
 * of the 3D site (components/engine/EngineReactPage.tsx), so every move between them and the 3D pages
 * happens in place, with no page load.
 *
 * The engine's router swaps in only the HTML of a page and runs no React in it, so each of these pages leaves an empty
 * #mp-about-root, and the engine's "about" view (scripts/patch-engine.mjs) says when one arrives and leaves:
 *   mp:about-cover                     the leaving 3D scene is going: fade in the arriving page's cover (About: its film,
 *                                      already playing; the others: their own background colour)
 *   mp:about-enter (detail: the view)  mount the real page into it; the cover hands over to it
 *   mp:about-leave                     unmount it once the view has faded (its smooth scroll and timers stop with it)
 * Mounted once in Shell, which every 3D page shares. (Each page is loaded only when it arrives: importing them here
 * directly looped back through the 3D pages' own modules.)
 *
 * Links inside a page: one to another page of the 3D site moves in place through the engine's router; any other link
 * loads the page in full (with the page curtain), since the React router cannot take over from a 3D page.
 */
type Mod = { default: ComponentType<{ inEngine?: boolean }> };
const PAGES: Record<string, { load: () => Promise<Mod>; bg: string }> = {
  '/about/': { load: () => import('../about/AboutPage') as Promise<Mod>, bg: '#000' },
  '/clients/': { load: () => import('../clients/GalleryClientsPage') as Promise<Mod>, bg: '#efded9' },
  '/design-your-space/': { load: () => import('../design/DesignYourSpace') as Promise<Mod>, bg: '#efded9' },
};
const isEnginePath = (p: string) =>
  ['/', '/contact/', '/world/', '/step-inside/', '/homev4/'].includes(p) || p in PAGES || p.startsWith('/projects/') || p.startsWith('/process/');

// Home (pages/index.tsx) is homev7 in a frame over the page, outside the part the router swaps: it is shown as Home
// arrives and hidden as it leaves, but kept alive, so coming back is instant and Home is where the visitor left it.
// The frame says when one of its links is clicked ({mp:'go'}); it is told when it is shown or hidden (its music).
const HOME = '/';
// (as in pages/index.tsx; back=1: made on the way back from another page, so its loader is the short one)
const HOME_FRAME = '/v7/index.html?embed=1&back=1';
const FRAME_CSS = 'position:fixed;inset:0;width:100%;height:100%;border:0;z-index:12500;background:#efded9';

type Highway = { redirect: (u: string) => void; running?: boolean };
type W = Window & { __mpPauseGl?: number };
// the 3D layer stops drawing while one of these pages covers it (theme.js checks this each frame), so About scrolls smoothly
const pauseGl = (on: boolean) => { (window as W).__mpPauseGl = on ? 1 : 0; };

// About's film (HERO_FILM in AboutPage.tsx). It is loaded in the background on every 3D page, so that on the way to
// About it can fade in over the leaving scene already playing (mp:about-cover), laid out exactly as About's own film
// at the top of the page; once About's own film is playing at the same moment, the cover goes.
const FILM = '/assets/about/mprime-about.mp4';

export default function EnginePageMount() {
  useEffect(() => {
    let root: Root | null = null;
    let host: HTMLElement | null = null;
    let timer = 0;
    let seq = 0;
    // these pages may switch the header between dark and light (About over its film); the 3D pages get it back as it was
    let navClass: string | null = null;
    let fv: HTMLVideoElement | null = null;
    let cover: HTMLDivElement | null = null;
    const filmEl = () => {
      if (!fv) {
        fv = document.createElement('video');
        Object.assign(fv, { src: FILM, muted: true, loop: true, playsInline: true, preload: 'auto' });
        fv.setAttribute('playsinline', '');
        fv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover';
        fv.load();
      }
      return fv;
    };
    const preload = window.setTimeout(filmEl, 2000);

    // ---- Home's frame ----
    let frameTimer = 0;
    const getFrame = () => document.getElementById('mp-home-frame') as HTMLIFrameElement | null;
    // on a first visit to Home the frame is already in the page (pages/index.tsx), on screen
    let homeOn = location.pathname === HOME && !!getFrame();
    const frame = () => {
      let f = getFrame();
      if (!f) {
        f = document.createElement('iframe');
        f.id = 'mp-home-frame';
        f.src = HOME_FRAME;
        f.title = 'M Prime Interiors';
        f.allow = 'autoplay; fullscreen';
        f.style.cssText = FRAME_CSS + ';opacity:0;visibility:hidden';
        document.body.appendChild(f);
      }
      return f;
    };
    const tell = (f: HTMLIFrameElement, what: 'show' | 'hide') => {
      try { f.contentWindow?.postMessage({ mp: what }, location.origin); } catch { /* not loaded yet */ }
    };
    const showHome = (fade: boolean) => {
      const f = frame();
      clearTimeout(frameTimer);
      homeOn = true;
      f.style.pointerEvents = '';
      f.style.visibility = 'visible';
      if (fade && f.style.opacity !== '1') {
        f.style.transition = 'none';
        f.style.opacity = '0';
        requestAnimationFrame(() => requestAnimationFrame(() => { f.style.transition = 'opacity .9s ease'; f.style.opacity = '1'; }));
      } else f.style.opacity = '1';
      tell(f, 'show');
    };
    const hideHome = () => {
      homeOn = false;
      const f = getFrame();
      if (!f) return;
      tell(f, 'hide');
      f.style.pointerEvents = 'none';
      f.style.transition = 'opacity .45s ease';
      f.style.opacity = '0';
      clearTimeout(frameTimer);
      frameTimer = window.setTimeout(() => { f.style.visibility = 'hidden'; }, 480);
    };
    const go = (href: string) => {
      const u = new URL(href, location.href);
      if (u.origin !== location.origin || u.pathname === location.pathname) return;
      const H = (window as unknown as { store?: { Highway?: Highway } }).store?.Highway;
      if (isEnginePath(u.pathname) && H && !H.running) H.redirect(u.href);
      else location.href = u.href;
    };
    // a link clicked in Home's frame
    const onMsg = (e: MessageEvent) => {
      const f = getFrame();
      if (e.origin !== location.origin || !f || e.source !== f.contentWindow) return;
      const d = e.data as { mp?: string; href?: string } | null;
      if (d && d.mp === 'go' && typeof d.href === 'string') go(d.href);
    };
    addEventListener('message', onMsg);
    const onCover = () => {
      cover?.remove();
      cover = null;
      // Home: its own frame fades in over the leaving scene
      if (location.pathname === HOME) { showHome(true); return; }
      const page = PAGES[location.pathname];
      if (!page) return;
      page.load(); // start loading the page's code while the cover fades in
      cover = document.createElement('div');
      // over the 3D layer and the page (z 40 / 41), under the header (z 80)
      cover.style.cssText = `position:fixed;inset:0;z-index:45;overflow:hidden;background:${page.bg};opacity:0;transition:opacity .9s ease;pointer-events:none`;
      if (location.pathname === '/about/') {
        const v = filmEl();
        const zoom = document.createElement('div');
        zoom.style.cssText = 'position:absolute;left:-10%;top:-10%;width:120%;height:120%';
        zoom.appendChild(v);
        cover.appendChild(zoom);
        v.play().catch(() => {});
      }
      document.body.appendChild(cover);
      const c = cover;
      requestAnimationFrame(() => requestAnimationFrame(() => { c.style.opacity = '1'; }));
    };
    // the page takes over from the cover (About: its own film, at the same moment in the film), then the cover fades
    const handOver = (el: HTMLElement, film: boolean) => {
      const c = cover;
      if (!c) return;
      let tries = film ? 0 : 60;
      const go = () => {
        const own = el.querySelector<HTMLVideoElement>('.ab-film video');
        if (!own && tries++ < 60) { requestAnimationFrame(go); return; }
        const drop = () => {
          c.style.transition = 'opacity .35s ease';
          c.style.opacity = '0';
          window.setTimeout(() => { c.remove(); if (cover === c) cover = null; }, 400);
        };
        if (!own) { requestAnimationFrame(() => requestAnimationFrame(drop)); return; }
        if (fv) { try { own.currentTime = fv.currentTime; } catch { /* not seekable yet */ } }
        own.play().catch(() => {});
        if (own.readyState >= 3 && !own.paused) drop();
        else {
          own.addEventListener('playing', drop, { once: true });
          window.setTimeout(drop, 1500);
        }
      };
      go();
    };

    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest('a');
      if (!a || a.target || !a.href || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const u = new URL(a.href, location.href);
      if (u.origin !== location.origin) return;
      e.preventDefault();
      e.stopPropagation();
      go(u.href);
    };
    const unmount = () => {
      seq++;
      root?.unmount();
      root = null;
      host?.removeEventListener('click', onClick, true);
      host = null;
      const nav = document.querySelector<HTMLElement>('.site-nav');
      if (nav && navClass !== null) nav.className = navClass;
      navClass = null;
    };
    const onEnter = (e: Event) => {
      clearTimeout(timer);
      unmount();
      if (location.pathname === HOME) {
        if (!homeOn) showHome(true);
        const n = seq;
        window.setTimeout(() => { if (n === seq && homeOn) pauseGl(true); }, 400);
        return;
      }
      host = (e as CustomEvent<HTMLElement>).detail?.querySelector<HTMLElement>('#mp-about-root') ?? null;
      if (!host) return;
      navClass = document.querySelector<HTMLElement>('.site-nav')?.className ?? null;
      const el = host;
      const n = ++seq;
      el.textContent = '';
      el.addEventListener('click', onClick, true);
      const page = PAGES[location.pathname];
      if (!page) return;
      page.load().then(({ default: Page }) => {
        if (n !== seq || host !== el) return; // left again before it loaded
        root = createRoot(el);
        root.render(<Page inEngine />);
        handOver(el, location.pathname === '/about/');
        // the leaving scene has finished by now (the page arrives after it); stop drawing the hidden 3D layer
        window.setTimeout(() => { if (n === seq) pauseGl(true); }, 400);
      });
    };
    const onLeave = () => {
      pauseGl(false);
      if (homeOn) hideHome();
      clearTimeout(timer);
      timer = window.setTimeout(() => { unmount(); window.scrollTo(0, 0); }, 750);
    };
    addEventListener('mp:about-cover', onCover);
    addEventListener('mp:about-enter', onEnter);
    addEventListener('mp:about-leave', onLeave);
    return () => {
      removeEventListener('mp:about-cover', onCover);
      removeEventListener('mp:about-enter', onEnter);
      clearTimeout(preload);
      clearTimeout(frameTimer);
      removeEventListener('message', onMsg);
      pauseGl(false);
      cover?.remove();
      removeEventListener('mp:about-leave', onLeave);
      clearTimeout(timer);
      unmount();
    };
  }, []);
  return null;
}
