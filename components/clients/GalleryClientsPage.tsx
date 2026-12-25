import { useEffect, useRef, useState } from 'react';
import NavBar from '../standalone/NavBar';
import { ProjectGround, RiseText, usePeel, PROJECT_INK } from '../standalone/ProjectLook';
import Link from 'next/link';
import Router from 'next/router';
import { PROJECTS, pic, SIZE, clientLink } from '../../content/projects.mjs';
import type { ClientGallery as Gallery, GalleryGroup, GalleryItem, TipKind } from './ClientGallery';
import SketchToSpace from './SketchToSpace';
import Roll from '../standalone/Roll';

/**
 * Our Clients: the layout and walk of shutabug.com's Index (its gallery and list views), dressed in the project pages'
 * look (components/standalone/ProjectLook.tsx, the Projects and project pages).
 *
 * Gallery: a ring corridor you walk round (components/clients/ClientGallery.ts), in the blush of the project pages.
 * Each group (Residential, Commercial, Hospitality) opens with a plaque; its first five projects hang on the outer wall
 * and the next three on the inner wall. At the foot: the group you are walking past in the project pages' two-part
 * title (serif italic with a slash over sans capitals, letters rising in), a white pill into its list, round pill
 * arrows that jump group to group, and a two line hint. A small tag follows the pointer over the pictures.
 *
 * List: the same groups, each under a two-part title, as rows of picture, client and project. The pictures peel in from
 * the corner as they scroll into view and flow under the cursor (data-peel, data-liquid: the site's own effects);
 * the caption carries the Projects cards' fine rule, which fills on hover, and their arrow.
 */

const ORDER = ['Residential', 'Commercial', 'Hospitality'] as const;
const SHAPES = ['card', 'tall', 'land', 'square'] as const;

const GROUPS: GalleryGroup[] = ORDER.map((name) => {
  const list = PROJECTS.filter((p) => p.key !== 'experiment' && p.category === name);
  return {
    name,
    title: name,
    count: list.length,
    items: list.map((p, i): GalleryItem => {
      const shape = SHAPES[i % SHAPES.length];
      const [w, h] = SIZE[shape];
      return { image: pic(p, shape), ratio: w / h, client: String(p.client), title: String(p.title), group: name, city: String(p.city), link: clientLink(p), about: String(p.overview) };
    }),
  };
}).filter((g) => g.items.length);

type View = 'gallery' | 'list';

const TIPS: Record<Exclude<TipKind, null>, string> = { look: 'Look closer', open: 'View client', 'open-group': 'Open the list' };

/** the arrow of the site's buttons and project cards (it points down and right; turn it for other ways) */
const Arrow = ({ turn = 0 }: { turn?: number }) => (
  <svg className="cgx-arrow" viewBox="0 0 20 20" aria-hidden="true" style={turn ? { rotate: turn + 'deg' } : undefined}>
    <path d="M.4 2.6l13.8 13.8H1.5v3.2h18.1V1.5h-3.2v12.7L2.6.4.4 2.6z" />
  </svg>
);


const idOf = (name: string) => 'cgx-' + name.toLowerCase();

// the page's state kept for Back (see the effect in the page), and when the last Back/Forward happened
const KEEP = 'mp-clients-view';

// A client row's picture grows from its place to fill the screen, then the client page opens under it and the
// picture fades into that page's opening film. The copy sits on <body>, outside React, so it lives through the page
// change. A click with a modifier key, or with reduced motion, simply follows the link.
function growInto(e: React.MouseEvent<HTMLAnchorElement>, href: string) {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
  const img = e.currentTarget.querySelector('img');
  if (!img || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  e.preventDefault();
  const r = img.getBoundingClientRect();
  const fly = document.createElement('img');
  fly.src = img.currentSrc || img.src;
  fly.alt = '';
  fly.setAttribute('aria-hidden', 'true');
  Object.assign(fly.style, { position: 'fixed', zIndex: '2147483004', objectFit: 'cover', pointerEvents: 'none', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', margin: '0' });
  document.body.appendChild(fly);
  Router.prefetch(href);
  const grow = fly.animate(
    [{ left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' }, { left: '0px', top: '0px', width: innerWidth + 'px', height: innerHeight + 'px' }],
    { duration: 800, easing: 'cubic-bezier(0.87,0,0.13,1)', fill: 'forwards' },
  );
  let gone = false;
  const fade = () => {
    if (gone) return; gone = true;
    fly.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 450, delay: 120, easing: 'ease-out', fill: 'forwards' }).onfinish = () => fly.remove();
  };
  grow.onfinish = () => {
    const done = () => { Router.events.off('routeChangeComplete', done); requestAnimationFrame(() => requestAnimationFrame(fade)); };
    Router.events.on('routeChangeComplete', done);
    Router.push(href, undefined, { scroll: true }).catch(fade);
    setTimeout(fade, 4000); // never left on screen
  };
}
let popTo = ''; // the page a Back/Forward went to, until the list reads it
let mountedOnce = false;
if (typeof window !== 'undefined') window.addEventListener('popstate', () => { popTo = location.pathname; });

// inEngine: mounted inside the 3D site (components/engine/EnginePageMount.tsx), whose own header stands in for NavBar
export default function GalleryClientsPage({ inEngine = false }: { inEngine?: boolean } = {}) {
  const roomRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const tipRef = useRef<HTMLSpanElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const gallery = useRef<Gallery | null>(null);
  const [view, setView] = useState<View>('gallery');
  const [filter, setFilter] = useState<string>('all'); // the list's filter tab: 'all' or a group name
  const [shown, setShown] = useState(false);
  const [landed, setLanded] = useState(false);
  const [group, setGroup] = useState(0);
  const [facing, setFacing] = useState(false);
  const [tip, setTip] = useState<TipKind>(null);
  const [touch, setTouch] = useState(false);

  usePeel();
  useEffect(() => setTouch(matchMedia('(hover: none)').matches), []);

  // the tag keeps its last words while it fades out
  const [tipText, setTipText] = useState('');
  useEffect(() => { if (tip) setTipText(TIPS[tip]); }, [tip]);

  // the room (three.js is loaded with it, only on this page)
  useEffect(() => {
    let alive = true;
    let g: Gallery | null = null;
    const fonts = document.fonts
      ? Promise.all([document.fonts.load('italic 400 78px "Cormorant Garamond"'), document.fonts.load('400 72px "Hanken Grotesk"'), document.fonts.load('500 44px "Hanken Grotesk"')]).catch(() => undefined)
      : Promise.resolve();
    Promise.all([import('./ClientGallery'), fonts]).then(([{ ClientGallery }]) => {
      if (!alive || !sceneRef.current || !roomRef.current) return;
      g = new ClientGallery(sceneRef.current, GROUPS, {
        onShown: () => setShown(true),
        onLanding: () => setLanded(true),
        onGroup: setGroup,
        onFace: setFacing,
        onTip: setTip,
        // (inside the 3D site the Next router cannot take over, so the client page loads in full)
        onOpen: (it) => { if (inEngine) location.href = it.link; else Router.push(it.link); },
        onLook: (it) => { Router.prefetch(it.link); },
        onOpenGroup: (i) => enterGroup(GROUPS[i].name),
      });
      gallery.current = g;
    });
    return () => {
      alive = false;
      g?.dispose();
      gallery.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // the drag, wheel and clicks are read on the whole room, so the words over it do not block a walk
  // the tag trails the pointer with a soft lag, so it feels carried rather than stuck to it
  const tipAt = useRef({ x: 0, y: 0, tx: 0, ty: 0, raf: 0 });
  const onRoomMove = (e: React.PointerEvent) => {
    const r = roomRef.current?.getBoundingClientRect();
    if (!tipRef.current || !r) return;
    const t = tipAt.current;
    t.tx = e.clientX - r.left; t.ty = e.clientY - r.top;
    if (t.raf) return;
    const step = () => {
      t.x += (t.tx - t.x) * 0.22; t.y += (t.ty - t.y) * 0.22;
      if (tipRef.current) tipRef.current.style.transform = `translate3d(${t.x}px, ${t.y}px, 0)`;
      t.raf = Math.abs(t.tx - t.x) + Math.abs(t.ty - t.y) > 0.3 ? requestAnimationFrame(step) : 0;
    };
    t.raf = requestAnimationFrame(step);
  };

  // the room holds the page still; the list scrolls with the page (so the peel and liquid hover see it)
  useEffect(() => {
    gallery.current?.setRunning(view === 'gallery');
    document.documentElement.classList.toggle('cgx-locked', view === 'gallery');
    if (view === 'list') requestAnimationFrame(() => dispatchEvent(new Event('resize')));
    return () => document.documentElement.classList.remove('cgx-locked');
  }, [view]);

  // Back from a client: the page comes back as it was left (the list view, its tab and where it was scrolled to),
  // not on the gallery at the top. Only on Back/Forward; opening Our Clients from the menu starts fresh.
  useEffect(() => {
    let saved: { view?: View; filter?: string; y?: number } = {};
    try { saved = JSON.parse(sessionStorage.getItem(KEEP) || '{}'); } catch (e) { /* private mode */ }
    // Back inside the app (a popstate just now), or Back onto a freshly loaded page (the browser's own Back/Forward)
    const nav = performance.getEntriesByType?.('navigation')[0] as PerformanceNavigationTiming | undefined;
    const backLoad = !mountedOnce && nav?.type === 'back_forward';
    mountedOnce = true;
    const backPop = popTo === location.pathname;
    popTo = '';
    if ((backLoad || backPop) && saved.view === 'list') {
      setFilter(saved.filter || 'all');
      setView('list');
      const y = saved.y || 0;
      [60, 300, 700].forEach((t) => setTimeout(() => window.scrollTo({ top: y }), t));
    }
  }, []);
  useEffect(() => {
    const save = () => {
      try { sessionStorage.setItem(KEEP, JSON.stringify({ view, filter, y: Math.round(window.scrollY) })); } catch (e) { /* private mode */ }
    };
    save();
    if (view !== 'list') return;
    // remembered at the click, before the next page scrolls the window to its top
    const onClick = (e: MouseEvent) => { if ((e.target as Element).closest?.('a')) save(); };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [view, filter]);

  // the list rows rise in as they come into view
  useEffect(() => {
    if (view !== 'list' || !listRef.current) return;
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => {
        if (e.isIntersecting) {
          (e.target as HTMLElement).setAttribute('data-shown', '');
          io.unobserve(e.target);
        }
      }),
      { rootMargin: '0px 0px -6% 0px', threshold: 0.12 },
    );
    listRef.current.querySelectorAll('[data-reveal]:not([data-shown])').forEach((n) => io.observe(n));
    return () => io.disconnect();
  }, [view, filter]);

  // "See the residential clients" opens the list on that group's tab
  function enterGroup(name: string) {
    setFilter(name);
    setView('list');
    window.scrollTo({ top: 0 });
  }

  function pickFilter(name: string) {
    setFilter(name);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const total = GROUPS.reduce((n, g) => n + g.count, 0);
  const listed = filter === 'all' ? GROUPS : GROUPS.filter((g) => g.name === filter);

  const now = GROUPS[group] ?? GROUPS[0];
  const hint = facing
    ? touch ? ['Tap the picture to open it', 'Tap away to step back'] : ['Click the picture to open it', 'Esc or click away to step back']
    : touch ? ['Swipe to walk round', 'Tap a picture to look closer'] : ['Scroll or drag to walk round', 'Click a picture to look closer'];

  return (
    <main className={'cgx is-' + view}>
      <style jsx global>{`
        html.cgx-locked, html.cgx-locked body { overflow: hidden; overscroll-behavior: none; }
        .cgx {
          /* the project pages' look: black ink on blush, soft grey for the quiet words, Hanken and Cormorant */
          --ink: ${PROJECT_INK}; --soft: rgba(0, 0, 0, 0.58); --line: rgba(0, 0, 0, 0.14); --rule: rgba(0, 0, 0, 0.22);
          --chip: rgba(255, 255, 255, 0.55); --ease: cubic-bezier(0.16, 1, 0.3, 1);
          --sans: 'Hanken Grotesk', system-ui, sans-serif; --serif: 'Cormorant Garamond', Georgia, serif;
          --gutter: clamp(20px, 3vw, 44px); --bar-h: 76px; --foot: 1.5rem;
          /* the right hand column (arrows, hint) keeps clear of the site's assistant button in the corner */
          --side: calc(var(--gutter) + 3.5rem);
          --wrap: min(1200px, calc(100% - 2 * clamp(20px, 4vw, 64px)));
          position: relative; min-height: 100vh; color: var(--ink); font: 400 15px/1.5 var(--sans);
        }
        .cgx-arrow { flex: none; width: 11px; height: 11px; fill: currentColor; transition: transform 0.5s var(--ease); }

        /* the white pill of the project pages, its arrow nudging on hover */
        .cgx-pill { display: inline-flex; align-items: center; gap: 10px; padding: 10px 20px; border: 0; border-radius: 9999px; background: var(--chip); color: #212121; font: 400 clamp(14px, 1.05vw, 16px)/1.2 var(--sans); white-space: nowrap; text-decoration: none; cursor: pointer; -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px); transition: background 0.4s var(--ease); }
        .cgx-pill:hover { background: #fff; }
        .cgx-pill:hover .cgx-arrow { transform: translate(2px, 2px); }
        .cgx-label { margin: 0; font: 500 clamp(11px, 0.8vw, 13px)/1.5 var(--sans); letter-spacing: 0.12em; text-transform: uppercase; }
        .cgx-serif { font: italic 400 1em/1 var(--serif); letter-spacing: -0.0167em; text-transform: uppercase; }
        .cgx-sans { font: 400 1em/0.9 var(--sans); letter-spacing: -0.0167em; text-transform: uppercase; }

        /* the room */
        .cgx-room { position: fixed; inset: 0; z-index: 1; overflow: hidden; touch-action: none; user-select: none; -webkit-user-select: none; cursor: grab; }
        .cgx.is-list .cgx-room { visibility: hidden; pointer-events: none; }
        .cgx-scene { position: absolute; inset: 0; opacity: 0; transition: opacity 0.45s ease-out; }
        .cgx-scene.is-shown { opacity: 1; }
        .cgx-scene canvas { display: block; }
        .cgx-caption { position: absolute; left: 50%; bottom: 4.5rem; transform: translate(-50%); display: grid; justify-items: center; gap: 0.9rem; width: min(40rem, 80vw); text-align: center; animation: cgx-walk-in 0.64s var(--ease); }
        .cgx-caption .cgx-label { color: var(--soft); }
        .cgx-caption { transition: opacity 0.4s var(--ease), visibility 0.4s; }
        .cgx-caption.is-away { opacity: 0; visibility: hidden; pointer-events: none; }
        .cgx-title { margin: 0; font-size: clamp(34px, 3.8vw, 64px); }
        .cgx-title .rise { text-align: center; }
        .cgx-nav { position: absolute; right: var(--side); bottom: 7.5rem; display: flex; gap: 0.6rem; animation: cgx-walk-in 0.64s var(--ease); }
        .cgx-round { display: grid; place-items: center; width: 46px; height: 46px; padding: 0; border: 0; border-radius: 50%; background: var(--chip); color: #212121; cursor: pointer; -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px); transition: background 0.4s var(--ease); }
        .cgx-round:hover { background: #fff; }
        .cgx-round[data-dir='prev']:hover .cgx-arrow { transform: translateX(-2px); }
        .cgx-round[data-dir='next']:hover .cgx-arrow { transform: translateX(2px); }
        .cgx-hint { position: absolute; right: var(--side); bottom: 3.6rem; display: grid; justify-items: end; gap: 0.3rem; margin: 0; color: var(--soft); font: 500 11.5px/1.5 var(--sans); letter-spacing: 0.08em; text-align: right; text-transform: uppercase; pointer-events: none; animation: cgx-walk-in 0.64s var(--ease); }
        .cgx-hint span + span { opacity: 0.75; }
        .cgx-tip { position: absolute; left: 0; top: 0; z-index: 2; pointer-events: none; }
        .cgx-tip span { display: block; padding: 9px 14px; border-radius: 9999px; background: #212121; color: #fff; font: 500 12px/1 var(--sans); letter-spacing: 0.08em; text-transform: uppercase; white-space: nowrap; opacity: 0; transform-origin: 0 0; transform: translate(1rem, 1rem) scale(0.9); transition: opacity 0.16s ease, transform 0.32s var(--ease); }
        .cgx-tip.is-on span { opacity: 1; transform: translate(1rem, 1rem); }
        .cgx-tip span { display: inline-flex; align-items: center; gap: 8px; }
        .cgx-tip-a { display: inline-flex; font-style: normal; animation: cgx-nudge 1.1s cubic-bezier(0.45, 0, 0.2, 1) infinite; }
        .cgx-tip-a :global(svg) { width: 10px; height: 10px; }
        @keyframes cgx-nudge { 0%, 100% { transform: translateX(0); } 50% { transform: translateX(4px); } }
        @media (prefers-reduced-motion: reduce) { .cgx-tip-a { animation: none; } }
        @media (hover: none) { .cgx-tip { display: none; } }
        @media (max-width: 1300px) {
          .cgx-hint { bottom: 5.4rem; }
          .cgx-nav { bottom: 9rem; }
        }
        /* phones: one tidy stack at the foot (title, pill, then the two arrows), clear of the corner buttons */
        @media (max-width: 52rem) {
          .cgx { --foot: max(1.1rem, env(safe-area-inset-bottom)); }
          .cgx-caption { bottom: calc(var(--foot) + 4.4rem); width: calc(100vw - 2 * var(--gutter)); gap: 0.55rem; }
          .cgx-caption .cgx-label { font-size: 10.5px; letter-spacing: 0.14em; }
          .cgx-title { font-size: clamp(28px, 8.4vw, 40px); }
          .cgx-caption .cgx-pill { padding: 9px 16px; font-size: 13.5px; }
          .cgx-nav { right: auto; left: 50%; bottom: var(--foot); transform: translate(-50%); gap: 0.5rem; }
          .cgx-round { width: 42px; height: 42px; }
          .cgx-hint { display: none; }
        }

        /* the Gallery / List switch, as the site's pill buttons (the chosen one filled dark) */
        .cgx-switch { position: fixed; z-index: 19; top: calc(var(--bar-h) + 0.6rem); right: var(--gutter); display: flex; gap: 2px; padding: 3px; border-radius: 9999px; background: var(--chip); -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px); }
        .cgx-switch button { padding: 8px 16px; border: 0; border-radius: 9999px; background: transparent; color: #212121; font: 400 14px/1.2 var(--sans); cursor: pointer; transition: background 0.4s var(--ease), color 0.4s var(--ease); }
        .cgx-switch button:hover { background: rgba(255, 255, 255, 0.7); }
        .cgx-switch button[aria-pressed='true'] { background: #212121; color: #fff; }

        /* the list's filter tabs, the Projects page's own: small pills in a frosted bar, the chosen one filled dark */
        .cgx-filters { position: fixed; z-index: 18; top: calc(var(--bar-h) + 0.6rem); left: 50%; transform: translate(-50%); max-width: calc(100vw - 2 * var(--gutter)); padding: 4px; border-radius: 9999px; background: var(--chip); -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px); animation: cgx-walk-in 0.64s var(--ease); }
        .cgx-filters__list { display: flex; gap: 4px; overflow-x: auto; scrollbar-width: none; }
        .cgx-filters__list::-webkit-scrollbar { display: none; }
        .cgx-filter { flex: none; display: inline-flex; align-items: flex-start; gap: 2px; padding: 6px 13px; border: 0.667px solid #e7e7e7; border-radius: 180px; background: transparent; color: #212121; font: 400 12px/1 var(--sans); letter-spacing: -0.324px; white-space: nowrap; cursor: pointer; transition: background 0.4s var(--ease), color 0.4s var(--ease), border-color 0.4s var(--ease); }
        .cgx-filter sup { font-size: 9px; line-height: 1; top: 0; vertical-align: top; }
        .cgx-filter:hover { background: rgba(255, 255, 255, 0.7); }
        .cgx-filter.is-active { border-color: #212121; background: #0f0b08; color: #fbf8ee; }

        /* the list */
        .cgx-list { position: relative; z-index: 1; display: none; width: var(--wrap); margin: 0 auto; padding: calc(var(--bar-h) + clamp(84px, 8vw, 130px)) 0 clamp(80px, 9vw, 140px); }
        @media (max-width: 52rem) {
          /* on a phone the switch and tabs sit at the top of the page and scroll away with it, so rows never pass under them */
          .cgx-filters { position: absolute; top: calc(var(--bar-h) + 3.7rem); }
          .cgx-switch { position: absolute; }
          .cgx-list { padding-top: calc(var(--bar-h) + 7.5rem); }
        }
        .cgx.is-list .cgx-list { display: block; }
        .cgx-compare { position: relative; z-index: 1; }
        .cgx-compare > section { padding-top: clamp(24px, 3vw, 48px); }
        .cgx-sec + .cgx-sec { margin-top: clamp(72px, 8vw, 130px); }
        .cgx-head { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 18px 32px; margin-bottom: clamp(20px, 2.4vw, 36px); }
        .cgx-head h2 { margin: 0; font-size: clamp(44px, 6vw, 110px); }
        .cgx-head h2 .cgx-serif { padding-left: 0.12em; }
        .cgx-side { display: flex; flex-direction: column; align-items: flex-end; gap: 14px; }
        .cgx-side .cgx-label { color: var(--soft); }
        .cgx-rows { margin: 0; padding: 0; list-style: none; border-top: 1px solid var(--line); }
        /* each row: a small even picture, and beside it the words from the top (name, project, a short paragraph)
           with the category and link on the Projects cards' fine rule at the foot, so no empty space above the text */
        .cgx-row { position: relative; display: grid; grid-template-columns: clamp(9rem, 22vw, 17rem) minmax(0, 1fr); align-items: stretch; gap: clamp(18px, 2.6vw, 40px); padding: clamp(18px, 1.8vw, 26px) 0; color: inherit; text-decoration: none; }
        .cgx-thumb { position: relative; display: block; aspect-ratio: 4 / 3; overflow: hidden; border-radius: 2px; background: #e3cfc9; }
        .cgx-thumb img { display: block; width: 100%; height: 100%; object-fit: cover; }
        .cgx-body { position: relative; display: flex; flex-direction: column; justify-content: space-between; gap: 14px; min-width: 0; padding: 2px 0 14px; }
        .cgx-text { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
        .cgx-name { font-size: clamp(17px, 1.35vw, 21px); font-weight: 500; line-height: 1.15; letter-spacing: -0.01em; }
        .cgx-meta { font-size: clamp(14px, 1.05vw, 16px); line-height: 1.3; color: var(--soft); }
        .cgx-about { max-width: 40rem; margin-top: 8px; font-size: clamp(13.5px, 0.98vw, 15px); line-height: 1.55; color: rgba(0, 0, 0, 0.7); display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; overflow: hidden; }
        .cgx-foot { display: flex; align-items: center; justify-content: space-between; gap: 16px; }
        .cgx-cat { font: 500 11px/1.4 var(--sans); letter-spacing: 0.12em; text-transform: uppercase; color: var(--soft); }
        .cgx-go { display: inline-flex; align-items: center; gap: 8px; font-size: 13px; letter-spacing: 0.04em; opacity: 0.72; transition: opacity 0.3s; }
        .cgx-row:hover .cgx-go { opacity: 1; }
        .cgx-row:hover .cgx-go .cgx-arrow { transform: translate(2px, 2px); }
        /* the Projects cards' fine rule under the caption, filling from the left on hover */
        .cgx-rule { position: absolute; left: 0; right: 0; bottom: 0; height: 1px; overflow: hidden; background: var(--rule); }
        .cgx-rule::after { content: ''; position: absolute; inset: 0; background: var(--ink); transform: scaleX(0); transform-origin: left center; transition: transform 0.7s var(--ease); }
        .cgx-row:hover .cgx-rule::after { transform: scaleX(1); }
        @media (max-width: 40rem) {
          .cgx-row { grid-template-columns: 36% minmax(0, 1fr); align-items: start; }
          .cgx-about { -webkit-line-clamp: 2; margin-top: 4px; }
          .cgx-cat { display: none; }
          .cgx-foot { justify-content: flex-start; }
          .cgx-side { align-items: flex-start; }
        }

        /* the words rise in as each row comes into view (the pictures peel in on their own) */
        .cgx-rows li[data-reveal] .cgx-text, .cgx-rows li[data-reveal] .cgx-foot { opacity: 0; transform: translateY(14px); transition: opacity 0.6s ease var(--reveal-delay), transform 0.9s var(--ease) var(--reveal-delay); }
        .cgx-rows li[data-shown] .cgx-text, .cgx-rows li[data-shown] .cgx-foot { opacity: 1; transform: none; }
        .cgx-side[data-reveal] { opacity: 0; transition: opacity 0.8s ease 0.3s; }
        .cgx-side[data-shown] { opacity: 1; }

        .cgx-sr { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }
        @keyframes cgx-walk-in { 0% { opacity: 0; } }
        @media (prefers-reduced-motion: reduce) {
          .cgx-rows li[data-reveal] .cgx-text, .cgx-rows li[data-reveal] .cgx-foot, .cgx-side[data-reveal] { opacity: 1; transition: none; transform: none; }
        }
      `}</style>
      <ProjectGround />
      {!inEngine && <NavBar tone="light" current="/clients/" />}

      <div className="cgx-room" ref={roomRef} onPointerMove={onRoomMove}>
        <div className={'cgx-scene' + (shown ? ' is-shown' : '')} ref={sceneRef} aria-hidden="true" />
        {landed && (
          <>
            <div className={'cgx-caption' + (facing ? ' is-away' : '')} key={now.name}>
              <p className="cgx-label">You are walking past</p>
              <h2 className="cgx-title" aria-label={now.title + ' clients'}>
                <RiseText className="cgx-serif" text={now.title + '/'} />
                <RiseText className="cgx-sans" text="Clients" delay={0.2} />
              </h2>
            </div>
            <div className="cgx-nav">
              <button type="button" className="cgx-round" data-dir="prev" aria-label="Previous group" onClick={() => gallery.current?.step(-1)}><Arrow turn={135} /></button>
              <button type="button" className="cgx-round" data-dir="next" aria-label="Next group" onClick={() => gallery.current?.step(1)}><Arrow turn={-45} /></button>
            </div>
            <p className="cgx-hint" aria-live="polite">
              {hint.map((h) => <span key={h}>{h}</span>)}
            </p>
          </>
        )}
        <span className={'cgx-tip' + (tip && landed ? ' is-on' : '')} ref={tipRef} aria-hidden="true">
          <span>{tipText} <i className="cgx-tip-a"><Arrow turn={-45} /></i></span>
        </span>
        <nav className="cgx-sr" aria-label="Client groups">
          <ul>{GROUPS.map((g) => <li key={g.name}><a href={'#' + idOf(g.name)} onClick={(e) => { e.preventDefault(); enterGroup(g.name); }}>{g.title}</a></li>)}</ul>
        </nav>
      </div>

      <div className="cgx-switch" role="group" aria-label="View">
        <button type="button" aria-pressed={view === 'gallery'} onClick={() => setView('gallery')}>Gallery</button>
        <button type="button" aria-pressed={view === 'list'} onClick={() => { setFilter('all'); setView('list'); }}>List</button>
      </div>

      {view === 'list' && (
        <div className="cgx-filters" role="group" aria-label="Filter clients">
          <div className="cgx-filters__list">
            <button type="button" className={'cgx-filter' + (filter === 'all' ? ' is-active' : '')} aria-pressed={filter === 'all'} onClick={() => pickFilter('all')}>
              All<sup>{total}</sup>
            </button>
            {GROUPS.map((g) => (
              <button key={g.name} type="button" className={'cgx-filter' + (filter === g.name ? ' is-active' : '')} aria-pressed={filter === g.name} onClick={() => pickFilter(g.name)}>
                {g.title}<sup>{g.count}</sup>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="cgx-list" ref={listRef}>
        <h1 className="cgx-sr">Our clients</h1>
        {view === 'list' && listed.map((g) => (
          <section className="cgx-sec" key={g.name} id={idOf(g.name)} aria-label={g.title}>
            <header className="cgx-head">
              <h2 aria-label={g.title + ' clients'}>
                <RiseText className="cgx-serif" text={g.title + '/'} />
                <RiseText className="cgx-sans" text="Clients" delay={0.2} />
              </h2>
              <div className="cgx-side" data-reveal="">
                <p className="cgx-label">{g.count} {g.count === 1 ? 'project' : 'projects'}</p>
                <a className="cgx-pill" data-roll="" href="/projects/"><Roll>All projects <Arrow /></Roll></a>
              </div>
            </header>
            <ul className="cgx-rows">
              {g.items.map((it, i) => (
                <li key={it.link} data-reveal="" style={{ ['--reveal-delay' as string]: `${Math.min(i, 4) * 0.06}s` }}>
                  <Link className="cgx-row" href={it.link} data-spa="" scroll onClick={(e) => growInto(e, it.link)}>
                    <span className="cgx-thumb" data-peel="" data-liquid="">
                      <img src={it.image} alt={it.title} loading="lazy" decoding="async" />
                    </span>
                    <span className="cgx-body">
                      <span className="cgx-text">
                        <span className="cgx-name">{it.client}</span>
                        <span className="cgx-meta">{it.title}, {it.city}</span>
                        {it.about && <span className="cgx-about">{it.about}</span>}
                      </span>
                      <span className="cgx-foot">
                        <span className="cgx-cat">{it.group} Interior</span>
                        <span className="cgx-go">View client <Arrow /></span>
                      </span>
                      <span className="cgx-rule" aria-hidden="true" />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      {/* the earlier Our Clients page's "Before & after / From sketch to space", at the foot of the list */}
      {view === 'list' && <div className="cgx-compare"><SketchToSpace /></div>}
    </main>
  );
}
