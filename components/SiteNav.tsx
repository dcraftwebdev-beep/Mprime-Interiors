import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import HomeMenu from './home/HomeMenu';
import { waLink } from '../content/site.mjs';
import gsap from 'gsap';
import { SITE_MENU } from './standalone/siteLinks';
import { SPA_PAGES } from './standalone/SiteLink';
import Link from 'next/link';

/**
 * The site's one header and side menu: the Projects page's own (logo, links with the serif roll on hover, the round
 * menu button, the menu that slides in from the right with its large serif links, contact and socials).
 *
 * On the 3D pages (`engine`) the engine's theme.js drives it, splitting the text and running the animations itself.
 * On every other page (`engine` off) the same markup arrives already split into letters, and the effect below plays
 * the engine's own timelines (same eases, durations and staggers), so the nav looks and moves the same everywhere.
 */

// the header shows the four main pages; every other page lives in the side menu
const MAIN = ['/', '/about/', '/projects/', '/contact/'];
const HEADER = MAIN.map((h) => SITE_MENU.find((l) => l.href === h)!);

// the menu button: the home page's black box with two short lines (the old round button's parts stay, hidden or
// restyled, because the 3D engine's theme.js animates them by class). On open its inner layer fills the box and the
// close mark turns in over the lines.
const BURGER_CSS =
  '.menu-btn.js-menu-toggle{width:60px;height:40px;border-radius:3px}' +
  '.menu-btn .menu-btn__bg{width:60px;height:40px;border-radius:3px;background-color:#111}' +
  '.menu-btn .menu-btn__icon{position:absolute;opacity:0}' +
  '.menu-btn .mp-burger{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;pointer-events:none}' +
  '.menu-btn .mp-burger i{display:block;width:30px;height:2px;background:#edeee5;transition:transform .6s cubic-bezier(.16,1,.3,1)}' +
  '@media (hover:hover){.menu-btn:hover .mp-burger i:first-child{transform:translateX(-4px)}.menu-btn:hover .mp-burger i:last-child{transform:translateX(4px)}}' +
  '.menu-btn .menu-btn__inner{width:60px;height:40px;border-radius:3px;z-index:2}' +
  '.menu-btn .menu-btn__inner-bg{border-radius:3px;background-color:#111}' +
  '.menu-btn .menu-btn__inner-icon{color:#edeee5;fill:#edeee5;width:14px;height:14px}' +
  // on the dark pages the box turns light so it still shows
  '.site-nav.dark .menu-btn .menu-btn__bg,.site-nav.dark .menu-btn .menu-btn__inner-bg{background-color:#edeee5}' +
  '.site-nav.dark .menu-btn .mp-burger i{background:#111}' +
  '.site-nav.dark .menu-btn .menu-btn__inner-icon{color:#111;fill:#111}' +
  // open, the button sits over the light menu panel: always the dark box with a light close mark
  '.site-nav.has-open-mobile-menu .menu-btn .menu-btn__inner-bg{background-color:#111}' +
  '.site-nav.has-open-mobile-menu .menu-btn .menu-btn__inner-icon{color:#edeee5;fill:#edeee5;stroke:#edeee5}' +
  // the side menu: on larger screens the four main pages are already in the header, so it lists only the others
  '.menu__nav{counter-reset:mpmenu}.menu__nav .js-menu-item{counter-increment:mpmenu}' +
  '.menu__nav-number::before{content:counter(mpmenu,decimal-leading-zero)}' +
  '@media (min-width:768px){.menu__nav .mp-menu-main{display:none!important}}';

// pages that are not the engine's own: the engine's router must leave them to the browser
// About, Our Clients and Design Your Space are pages of the 3D site too (components/engine/EngineReactPage.tsx), so they
// move in place like Contact and Projects
const engineHref = (h: string) => h;
const ENGINE_PAGES = ['/', '/projects/', '/process/', '/contact/', '/world/', '/step-inside/', '/homev4/', '/about/', '/clients/', '/design-your-space/'];

// the 3D room's entrance (pages/entrance.tsx): a menu item on the 3D pages, shown only while on Contact, where it glides
// the camera back out of the room to its door. (The 3D pages keep this menu across their page changes, so a class on
// <html> follows the address.)
const ENTRANCE = { href: '/step-inside/', label: 'Step Inside' };
// (with it, the 3D pages' header row: the last item ran under the 60px menu box, so the row keeps clear of it)
const ENTRANCE_CSS = '@media (min-width:640px){.js-navigation .js-nav-inner{margin-right:40px}}' +
  '.mp-menu-entrance{display:none!important}html.mp-at-contact .menu__nav .mp-menu-entrance{display:flex!important}html.mp-at-contact .nav-item.mp-menu-entrance{display:block!important}';

type Cta = { href: string };

function Chars({ text, cls }: { text: string; cls: string }) {
  return (
    <>
      {[...text].map((c, i) =>
        c === ' ' ? ' ' : (
          <div className={cls} key={i} style={{ position: 'relative', display: 'inline-block' }}>
            {c}
          </div>
        ),
      )}
    </>
  );
}

function NavA({ href, engine, className, label, children, extra }: { href: string; engine: boolean; className: string; label: string; children: ReactNode; extra?: Record<string, string> }) {
  const props = { className, 'aria-label': label, ...extra };
  if (engine) {
    return (
      <a href={href} {...props} {...(ENGINE_PAGES.includes(href) ? {} : { 'data-router-disabled': '' })}>
        {children}
      </a>
    );
  }
  return SPA_PAGES.includes(href) ? (
    <Link href={href} data-spa="" {...props}>
      {children}
    </Link>
  ) : (
    <a href={href} {...props}>
      {children}
    </a>
  );
}

// the menu box in the top right corner: the home page's hover menu (components/home/HomeMenu.tsx) with every page.
// The old round button and full screen menu stay in the markup, hidden, because the 3D engine's theme.js looks them up.
const HOVER_CSS = '.site-nav .js-menu-toggle{display:none!important}' +
  // the page you are on keeps its name in the serif italic, as a link does under the pointer (Symphony of Spaces' header)
  '.nav-item[aria-current=page] .nav-item__text{opacity:0!important}' +
  '.nav-item[aria-current=page] .nav-item__text--hover{opacity:1!important}' +
  '.nav-item[aria-current=page] .nav-item__text--hover *{transform:none!important;translate:none!important}' +
  '.site-nav .js-navigation{gap:0}';

export default function SiteNav({ engine = false, cta, tone = 'light' }: { engine?: boolean; cta?: Cta; tone?: 'light' | 'dark' }) {
  const root = useRef<HTMLDivElement>(null);
  // the page being shown (the 3D pages change it without a page load), to mark it in the menu
  const [here, setHere] = useState('');
  useEffect(() => {
    const tick = () => setHere((p) => (p === location.pathname ? p : location.pathname));
    tick();
    const t = window.setInterval(tick, 500);
    return () => clearInterval(t);
  }, []);
  // on the 3D pages a link to another 3D page goes through the engine's own page change (no page load), unless the
  // engine already took the click; every other link is left to the browser and the page curtain
  const onMenuLink = (e: MouseEvent<HTMLAnchorElement>, href: string) => {
    if (href === location.pathname) { e.preventDefault(); return true; }
    if (!engine || e.defaultPrevented || !ENGINE_PAGES.includes(href)) return true;
    const H = (window as unknown as { store?: { Highway?: { redirect: (u: string) => void; running?: boolean } } }).store?.Highway;
    if (!H || H.running) return true;
    e.preventDefault();
    H.redirect(location.origin + href);
    return true;
  };
  const split = !engine;
  const hrefOf = (href: string) => (href === '/contact/' && cta ? cta.href : engine ? engineHref(href) : href);

  // before paint: the states the engine sets when it starts (letters folded away, items off to the right)
  useLayoutEffect(() => {
    if (engine) return;
    const el = root.current!;
    el.querySelectorAll<HTMLElement>('.js-menu-item').forEach((item, e) => {
      gsap.set(item.querySelectorAll('.js-menu-chars'), { scaleX: 0, opacity: 0, x: (k: number) => `${k * (0.9 * k)}px` });
      gsap.set(item, { x: `${10 * (e + 1)}%` });
    });
    gsap.set(el.querySelectorAll('.js-menu-hover-chars'), { scaleX: 0, opacity: 0 });
    gsap.set(el.querySelectorAll('.js-menu-hover-text'), { opacity: 1, x: '-10%' });
    gsap.set(el.querySelectorAll('.js-nav-item-hover-chars'), { yPercent: 150 });
    el.querySelectorAll<HTMLElement>('.nav-item__text--hover').forEach((t) => { t.style.opacity = '1'; });
  }, [engine]);

  useEffect(() => {
    if (engine) return;
    const el = root.current!;
    const q = <T extends Element = HTMLElement>(s: string) => el.querySelector<T & Element>(s) as T;
    const qa = (s: string) => [...el.querySelectorAll<HTMLElement>(s)];
    const touch = !window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const sm = window.matchMedia('(min-width: 768px)');
    const body = document.body;
    const offs: (() => void)[] = [];
    const on = (t: EventTarget, ev: string, fn: EventListener) => { t.addEventListener(ev, fn); offs.push(() => t.removeEventListener(ev, fn)); };

    const inner = q('.js-nav-inner');
    const button = q('.js-menu-toggle');
    const buttonBg = q('.js-menu-toggle-bg');
    const buttonInnerBg = q('.js-menu-toggle-inner-bg');
    const buttonInnerIcon = q('.js-menu-toggle-inner-icon');
    const icon = q('.js-menu-icon');
    const iconInner = qa('.js-menu-icon-circle');
    const menu = q('.js-menu');
    const menuInner = q('.js-menu-inner');
    const menuItems = qa('.js-menu-item');
    const menuText = qa('.js-menu-text');
    const menuLinks = qa('.js-menu-link');
    const socials = qa('.js-social-links');
    const worldIcon = q('.js-menu-world-icon');
    const underline = qa('.js-active-underline');
    const wrapper = q('.js-menu-wrapper');
    const navItems = qa('.js-nav-item');

    // the page you are on shows pale in the menu, with its underline
    let activeItem: HTMLElement | null = null;
    const updateActive = () => {
      activeItem = null;
      menuItems.forEach((m) => {
        m.classList.remove('active');
        if ((m as HTMLAnchorElement).href === location.href) { m.classList.add('active'); activeItem = m; }
      });
    };
    updateActive();

    // header links: the letters roll up and the serif copy rolls in after them
    navItems.forEach((t) => {
      const roll = (ev: Event) => {
        const enter = ev.type === 'mouseenter';
        gsap.timeline({ defaults: { ease: 'circ.inOut' } })
          .to(t.querySelectorAll('.js-nav-item-chars'), { yPercent: enter ? -120 : 0, stagger: { each: 0.014 } })
          .to(t.querySelectorAll('.js-nav-item-hover-chars'), { yPercent: enter ? 0 : 150, stagger: { each: 0.014 } }, '<0.014');
      };
      on(t, 'mouseenter', roll);
      on(t, 'mouseleave', roll);
    });

    // once the page scrolls, the links slide off to the right behind the menu button (768 px and up)
    const navInnerWidth = inner.offsetWidth;
    const navTl = gsap.timeline({ paused: true, defaults: { ease: 'expo.inOut' } })
      .to(navItems, { x: navInnerWidth, ease: 'expo.in', stagger: -0.04, duration: 0.8 })
      .to(iconInner[0], { x: 9, ease: 'expo.inOut', duration: 0.6 }, '<0.2')
      .to(iconInner[1], { x: -9, ease: 'expo.inOut', duration: 0.6 }, '<')
      .set(inner, { autoAlpha: 0 });
    let hidden = false;
    const onScroll = () => {
      if (!sm.matches) return;
      if (window.scrollY > 0 && !hidden) { hidden = true; navTl.play(); }
      else if (window.scrollY <= 0 && hidden) { hidden = false; navTl.reverse(); }
    };
    on(window, 'scroll', onScroll);
    onScroll();

    // the menu item hovers: the sans letters fold away and the serif italic unfolds
    const itemTl = menuItems.map((t) => {
      const a = gsap.timeline({ paused: true, defaults: { ease: 'expo.inOut', duration: 0.8 } });
      a.to(t.querySelectorAll('.js-menu-chars'), { scaleX: 0, opacity: 0, x: '50%', duration: 0.6, stagger: 0.03 })
        .to(t.querySelectorAll('.js-menu-hover-chars'), { scaleX: 1, opacity: 1, duration: 0.6, stagger: 0.03 }, '<0.1')
        .to(t.querySelector('.js-menu-hover-text'), { x: '5%' }, '<')
        .to(t.querySelector('.js-menu-number'), { x: '100%' }, '<');
      const r = t.querySelector('.js-menu-world-icon');
      if (r) a.to(r, { x: '40%', y: '-40%', scaleX: -1 }, '<');
      return a;
    });

    let isAnimating = false;
    let current: gsap.core.Timeline | null = null;

    const openTl = gsap.timeline({
      paused: true,
      defaults: { ease: 'expo.inOut', duration: 1 },
      onComplete: () => { isAnimating = false; current?.play(); },
      onReverseComplete: () => {
        updateActive();
        isAnimating = false;
        menuText.forEach((e) => { e.style.opacity = '1'; });
        menu.style.removeProperty('transform');
        menuInner.style.removeProperty('transform');
      },
    })
      .to(menu, { x: '0%' }, 0)
      .to(menuInner, { x: '0%' }, 0)
      .to(menuItems, { x: 0 }, '<')
      .to(underline, { width: '100%', x: 0 }, '<');
    menuItems.forEach((m) => openTl.to(m.querySelectorAll('.js-menu-chars'), { x: 0, opacity: 1, scaleX: 1, stagger: 0.02 }, '<'));
    if (worldIcon) openTl.to(worldIcon, { opacity: 1, scaleX: 1 }, '<0.1');
    openTl.to(menuLinks, { opacity: 1, stagger: 0.075 }, '<0.1')
      .to(inner, { autoAlpha: 0, duration: 0.4 }, '<')
      .to(socials, { opacity: 1, duration: 0.7 }, '<');

    const btnTl = gsap.timeline({ paused: true, defaults: { ease: 'expo.inOut' } })
      .to(buttonInnerBg, { scale: 1, duration: 1 }, '<')
      .to(buttonInnerIcon, { rotate: 0, scale: 1, duration: 1 }, '<')
      .to(iconInner[0], { x: 4.5, duration: 0.5 }, '<0.1')
      .to(iconInner[1], { x: -4.5, duration: 0.5 }, '<');

    const hoverTl = gsap.timeline({ paused: true }).to(icon, { rotate: '180deg', ease: 'expo.inOut', duration: 0.5 });

    const isOpen = () => body.classList.contains('has-open-mobile-menu');
    const setOpenClass = (o: boolean) => {
      body.classList.toggle('has-open-mobile-menu', o);
      el.classList.toggle('has-open-mobile-menu', o);
      button.setAttribute('aria-expanded', String(o));
      menu.setAttribute('aria-hidden', String(!o));
    };
    const openMenu = () => {
      setOpenClass(true);
      isAnimating = true;
      wrapper.style.display = 'block';
      openTl.play();
      btnTl.play();
    };
    const closeMenu = () => {
      setOpenClass(false);
      isAnimating = true;
      wrapper.style.display = 'none';
      openTl.reverse();
      btnTl.reverse();
    };
    const toggle = () => {
      if (isOpen()) {
        gsap.timeline({ defaults: { ease: 'none', duration: 0.1 } }).to(buttonInnerBg, { scale: 0.9 }).to(buttonInnerBg, { scale: 1, onComplete: closeMenu });
      } else {
        openMenu();
        gsap.timeline({ defaults: { ease: 'none', duration: 0.1 } }).to(buttonBg, { scale: 0.9 }).to(buttonBg, { scale: 1 });
      }
    };
    on(button, 'click', toggle);
    on(wrapper, 'click', toggle);
    on(window, 'keydown', ((e: KeyboardEvent) => { if (e.key === 'Escape' && isOpen()) closeMenu(); }) as EventListener);

    menuItems.forEach((m, i) => {
      on(m, 'click', () => {
        if (m === activeItem) return;
        if (!isAnimating && !touch) (m.querySelector('.js-menu-text') as HTMLElement).style.opacity = '0';
        closeMenu();
      });
      if (touch) return;
      on(m, 'mouseenter', () => {
        if (m === activeItem) return;
        current = itemTl[i];
        if (isAnimating) return;
        current.play();
      });
      on(m, 'mouseleave', () => {
        if (m === activeItem) return;
        itemTl[i].reverse();
        current = null;
      });
    });

    if (!touch) {
      on(button, 'mouseenter', () => {
        if (isOpen()) return;
        hoverTl.play();
        gsap.timeline().to(buttonBg, { scale: 1.15, duration: 0.25, ease: 'none' }).to(buttonBg, { scale: 1, duration: 0.25, ease: 'none' }, '<0.15');
      });
      on(button, 'mouseleave', () => { if (!isOpen()) hoverTl.reverse(); });
    }

    return () => {
      offs.forEach((f) => f());
      [navTl, openTl, btnTl, hoverTl, ...itemTl].forEach((t) => t.kill());
      body.classList.remove('has-open-mobile-menu');
    };
  }, [engine]);

  // the Entrance item shows only on Contact: html.mp-at-contact follows the address, including the 3D engine's own page
  // changes (it moves with history.pushState, no reload)
  useEffect(() => {
    if (!engine) return;
    // in the room (Step Inside) the footer button offers the 3D walkthrough; everywhere else the usual consultation
    const ctaLabel = () => {
      const label = location.pathname.indexOf(ENTRANCE.href) === 0 ? 'Book a 3D walkthrough' : 'Book a consultation';
      document.querySelectorAll<HTMLAnchorElement>('.js-rebrand-btn[href^="https://wa.me/"], .js-rebrand-btn[href="/contact/"]').forEach((a) => {
        if (a.title === label) return;
        a.title = label;
        // the button opens a WhatsApp chat; in the room the first message asks for the walkthrough
        a.href = waLink(label === 'Book a consultation' ? undefined : 'Hello M Prime Interiors, I would like to book a 3D walkthrough.');
        a.target = '_blank';
        a.rel = 'noopener';
        a.querySelectorAll('.btn__text').forEach((t) => { t.textContent = label; });
        const svg = a.querySelector('svg');
        if (svg) requestAnimationFrame(() => {
          svg.setAttribute('width', String(a.offsetWidth));
          svg.setAttribute('height', String(a.offsetHeight));
        });
      });
    };
    const set = () => {
      document.documentElement.classList.toggle('mp-at-contact', /^\/contact\/?$/.test(location.pathname));
      ctaLabel();
    };
    set();
    const h = window.history;
    const push = h.pushState, swap = h.replaceState;
    h.pushState = function (...a: Parameters<History['pushState']>) { push.apply(h, a); set(); };
    h.replaceState = function (...a: Parameters<History['replaceState']>) { swap.apply(h, a); set(); };
    window.addEventListener('popstate', set);

    // scrolling up on Contact glides back out to the room (the same room). It follows the menu link, so the engine makes
    // the same camera move as a click.
    const atContact = () => /^\/contact\/?$/.test(location.pathname);
    let lockUntil = 0, acc = 0, accAt = 0, touchY: number | null = null;
    const busy = () => {
      if (performance.now() < lockUntil) return true;
      if (document.querySelector('.has-open-mobile-menu')) return true;
      const loader = document.querySelector<HTMLElement>('.js-loader');
      return !!loader && loader.offsetParent !== null && getComputedStyle(loader).visibility !== 'hidden' && getComputedStyle(loader).opacity !== '0';
    };
    const go = (down: boolean) => {
      if (busy()) return;
      // down in the room is the walk to the bedroom now (home-decor.js), so only Contact's way back up stays here
      const sel = !down && atContact() ? `a[href="${ENTRANCE.href}"]` : '';
      if (!sel) return;
      // only when the page itself has nowhere left to scroll that way
      const se = document.scrollingElement || document.documentElement;
      if (down ? se.scrollTop + innerHeight < se.scrollHeight - 2 : se.scrollTop > 2) return;
      const a = document.querySelector<HTMLAnchorElement>(`.js-navigation ${sel}`) || document.querySelector<HTMLAnchorElement>(sel);
      if (!a) return;
      lockUntil = performance.now() + 2600;
      acc = 0;
      a.click();
    };
    const onWheel = (e: WheelEvent) => {
      const now = performance.now();
      if (now - accAt > 250) acc = 0;
      accAt = now;
      acc += e.deltaY;
      if (Math.abs(acc) > 60) go(acc > 0);
    };
    const onTouchStart = (e: TouchEvent) => { touchY = e.touches[0]?.clientY ?? null; };
    const onTouchEnd = (e: TouchEvent) => {
      const y = e.changedTouches[0]?.clientY;
      if (touchY != null && y != null && Math.abs(touchY - y) > 60) go(touchY > y);
      touchY = null;
    };
    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    return () => {
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchend', onTouchEnd);
      h.pushState = push;
      h.replaceState = swap;
      window.removeEventListener('popstate', set);
      document.documentElement.classList.remove('mp-at-contact');
    };
  }, [engine]);

  const navText = (label: string) =>
    split ? <Chars text={label} cls="js-nav-item-chars" /> : label;

  return (
    <div ref={root} className={`site-nav${tone === 'dark' ? ' dark' : ''}`} style={engine ? { display: 'contents' } : undefined}>
      {/* pinned to the top: a fixed box with no top of its own sits wherever the page's padding puts it */}
      <header className="header fixed d-flex items-center w-1/1 p-1 px-2@sm z-80 justify-center justify-between@sm" style={{ top: 0, left: 0 }}>
        <div className="header__logo d-flex absolute relative@sm items-center flex-no-shrink h-1/1 pointer-events-none">
          <a href="/" className="d-block pointer-events-auto" data-cursor="hide">
            {/* wordmark: M PRIME in the display serif, a hairline, INTERIORS small and tracked in the sans */}
            <svg className="mp-logo" viewBox="0 0 1320 170" role="img" aria-label="M Prime Interiors">
              <text x="2" y="128" fontFamily="Cormorant Garamond, Georgia, serif" fontSize="150" letterSpacing="14" textLength="756" lengthAdjust="spacing">
                M PRIME
              </text>
              <rect x="800" y="34" width="3" height="96" />
              <text x="840" y="101" fontFamily="Hanken Grotesk, Helvetica, Arial, sans-serif" fontSize="74" letterSpacing="14" textLength="476" lengthAdjust="spacing">
                INTERIORS
              </text>
            </svg>
          </a>
        </div>
        <div className="d-flex justify-end items-center w-1/1 w-auto@sm js-navigation">
          <nav className="overflow-hidden d-block js-nav-inner" data-cursor="navWrapper">
            <div className="d-none d-flex@sm align-center justify-end">
              {(engine ? [...HEADER, ENTRANCE] : HEADER).map((l) => (
                <NavA
                  key={l.href}
                  href={hrefOf(l.href)}
                  engine={engine}
                  label={l.label}
                  className={`nav-item js-nav-item${l.href === '/' ? ' js-nav-home' : ''}${l.href === '/contact/' ? ' js-nav-contact' : ''}${l === ENTRANCE ? ' mp-menu-entrance' : ''}`}
                  extra={{ 'data-cursor': 'navItem', 'data-audio-enter': 'audio.ratchet', ...(here === l.href ? { 'aria-current': 'page' } : {}) }}
                >
                  <div className="relative">
                    <div className="nav-item__text t-lh-1.1 t-1.2 js-nav-item-text">{navText(l.label)}</div>
                    <div className="nav-item__text--hover t-lh-0.9 absolute t-serif t-1.3 t-italic js-nav-item-hover-text" style={l.href === '/' || l.href === '/contact/' ? undefined : { paddingLeft: '0.1rem' }}>
                      {split ? <Chars text={l.label} cls="js-nav-item-hover-chars" /> : l.label}
                    </div>
                  </div>
                </NavA>
              ))}
            </div>
          </nav>
          <button className="btn btn--circle menu-btn d-flex js-menu-toggle" data-cursor="hide" data-audio-enter="audio.hover" aria-expanded="false" aria-controls="site-menu">
            <span className="sr">Toggle Menu</span>
            <div className="btn__bg absolute d-block menu-btn__bg js-menu-toggle-bg" />
            <span className="mp-burger" aria-hidden="true"><i /><i /></span>
            <svg viewBox="0 0 14 5" className="btn__icon menu-btn__icon relative js-menu-icon" fill="none" aria-hidden="true">
              <circle cx="2.4" className="js-menu-icon-circle" cy="2.4" r="2.4" fill="#212121" />
              <circle cx="11.6" className="js-menu-icon-circle" cy="2.4" r="2.4" fill="#212121" />
            </svg>
            <div className="btn__inner menu-btn__inner absolute">
              <span className="btn__inner-bg menu-btn__inner-bg js-menu-toggle-inner-bg" />{' '}
              <svg className="btn__inner-icon menu-btn__inner-icon js-menu-toggle-inner-icon">
                <use xlinkHref="/assets/images/svgsprite.svg#close" />
              </svg>
            </div>
          </button>
          <HomeMenu
            corner="top"
            links={engine ? SITE_MENU.map((l) => ({ ...l, href: engineHref(l.href) })) : SITE_MENU}
            inHeader={engine ? MAIN.map(engineHref) : MAIN}
            headerSel=".site-nav .js-nav-inner"
            current={here}
            onLink={onMenuLink}
            linkAttrs={engine ? (href) => (ENGINE_PAGES.includes(href) ? {} : { 'data-router-disabled': '' }) : undefined}
          />
        </div>
      </header>
      <div id="site-menu" className="menu open overflow-hidden fixed z-70 h-1/1 js-menu" aria-hidden={engine ? undefined : true}>
        <div className="menu__inner absolute h-1/1 d-flex justify-center justify-start@lg items-center js-menu-inner">
          {/* small photos in the empty space either side of the centred menu (tablet and small laptop widths) */}
          <div className="mp-menu-art" aria-hidden="true">
            <img className="mp-menu-art__a" src="/assets/menu/menu-1.jpg" alt="" width={360} height={450} loading="lazy" decoding="async" />
            <img className="mp-menu-art__b" src="/assets/menu/menu-2.jpg" alt="" width={440} height={330} loading="lazy" decoding="async" />
            <img className="mp-menu-art__c" src="/assets/menu/menu-3.jpg" alt="" width={440} height={330} loading="lazy" decoding="async" />
            <img className="mp-menu-art__d" src="/assets/menu/menu-4.jpg" alt="" width={360} height={450} loading="lazy" decoding="async" />
          </div>
          <div className="menu__nav d-flex items-start w-auto w-1/1@lg">
            {(engine ? SITE_MENU.flatMap((l) => (l.href === '/contact/' ? [l, ENTRANCE] : [l])) : SITE_MENU).map((l) => {
              const world = l.href === '/world/';
              return (
                <NavA
                  key={l.href}
                  href={engine ? engineHref(l.href) : l.href}
                  engine={engine}
                  label={l.label}
                  className={`menu__nav-item relative d-flex items-start js-menu-item${MAIN.includes(l.href) ? ' mp-menu-main' : ''}${l.href === '/' ? ' js-nav-home' : ''}${l.href === '/contact/' ? ' js-nav-contact' : ''}${l === ENTRANCE ? ' mp-menu-entrance' : ''}`}
                  extra={{ 'data-cursor': 'hide' }}
                >
                  <span className="menu__nav-number js-menu-number" />{' '}
                  <span className="menu__text t-ls-tighter relative js-menu-text">
                    {split ? <Chars text={l.label} cls="js-menu-chars" /> : `\n${l.label}\n`}
                    <span className="menu__underline js-active-underline" />
                  </span>{' '}
                  <span className={`${world ? '' : 't-serif '}t-italic t-ls-tighter menu__hover-text js-menu-hover-text`}>
                    {split ? <Chars text={l.label} cls="js-menu-hover-chars" /> : l.label}
                  </span>
                  {world && (
                    <>
                      {' '}
                      <span className="menu__world js-menu-world-icon">
                        <svg>
                          <use xlinkHref="/assets/images/svgsprite.svg#globe" />
                        </svg>
                      </span>
                    </>
                  )}
                </NavA>
              );
            })}
          </div>
          <div className="menu__footer absolute d-flex justify-between items-end">
            <div>
              {[
                ['mailto:mprimearchitects@gmail.com', 'mprimearchitects@gmail.com'],
                ['tel:+919655353454', '+91 96553 53454'],
              ].map(([href, text]) => (
                <a key={href} className="d-block arrow-link js-menu-link" data-audio-enter="audio.ratchet" href={href} data-cursor="hide">
                  <span>
                    <span>
                      <span>{'⮡ '}</span>
                    </span>
                    {text}
                  </span>
                </a>
              ))}
            </div>
            <div className="overflow-hidden">
              {/* M Prime's own channels (also in the Symphony of Spaces info panel, public/symphony-of-spaces/index.html) */}
              {[['Instagram', 'https://www.instagram.com/mprime_interiors/'], ['YouTube', 'https://www.youtube.com/@m-primearchitects']].map(([s, href]) => (
                <a key={s} className="social-link arrow-link js-social-links" data-audio-enter="audio.ratchet" href={href} target="_blank" rel="noopener" data-cursor="hide">
                  <span>
                    <span>
                      <span>{'⮡ '}</span>
                    </span>
                    {s}
                  </span>
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>
      <div className="fixed fill z-40 js-menu-wrapper" style={{ display: 'none' }} />
      <style dangerouslySetInnerHTML={{ __html: BURGER_CSS + HOVER_CSS + (engine ? ENTRANCE_CSS : '') }} />
    </div>
  );
}
