import { useEffect, useState } from 'react';
import styles from './standalone.module.css';

// top bar: the main pages
const LINKS = [
  { href: '/', label: 'Index' },
  { href: '/projects/', label: 'Projects' },
  { href: '/process/', label: 'Process' },
  { href: '/symphony-of-spaces/', label: 'Symphony of Spaces' },
  { href: '/contact/', label: 'Contact' },
];

// side menu: every page, in the same order as the site's own menu
const MENU = [
  { href: '/', label: 'Index' },
  { href: '/projects/', label: 'Projects' },
  { href: '/process/', label: 'Process' },
  { href: '/studio/', label: 'Studio' },
  { href: '/signature/', label: 'Signature Homes' },
  { href: '/symphony-of-spaces/', label: 'Symphony of Spaces' },
  { href: '/contact/', label: 'Contact' },
  { href: '/world/', label: 'World' },
];

type Estate = { label: string; link: { href: string; label: string }; logoShown: boolean; onLight?: boolean };

/**
 * Header shared by the standalone pages. `tone` is the page surface, so the text stays readable.
 * `estate` switches to the slim residence-site bar: menu and a label on the left, the wordmark in the middle
 * (shown when `logoShown`), one link on the right; the side menu then opens from the left.
 */
export default function NavBar({ tone, current, estate }: { tone: 'light' | 'dark'; current: string; estate?: Estate }) {
  const [open, setOpen] = useState(false);
  // like the main site's header: once the page scrolls, the logo and links step away and only the menu button stays
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const menu = (
    <>
      <div className={`${styles.scrim} ${open ? styles.scrimOn : ''}`} onClick={() => setOpen(false)} />
      <aside id="side-menu" className={`${styles.menu} ${estate ? styles.menuLeft : ''} ${open ? styles.menuOn : ''}`} aria-hidden={!open}>
        <nav className={styles.menuNav} aria-label="Menu">
          {MENU.map((l, i) => (
            <a key={l.href} href={l.href} tabIndex={open ? 0 : -1} aria-current={l.href === current ? 'page' : undefined}>
              <small>{String(i + 1).padStart(2, '0')}</small>
              {l.label}
            </a>
          ))}
        </nav>
        <a className={styles.menuMail} href="mailto:hello@mprimeinteriors.example" tabIndex={open ? 0 : -1}>
          hello@mprimeinteriors.example
        </a>
      </aside>
    </>
  );

  if (estate) {
    return (
      <>
        <header className={`${styles.estate} ${estate.onLight ? styles.estateLight : ''} ${open ? styles.estateOpen : ''}`}>
          <button type="button" className={styles.estateMenu} onClick={() => setOpen((o) => !o)} aria-label={open ? 'Close menu' : 'Menu'} aria-expanded={open} aria-controls="side-menu">
            <span className={styles.burger}>
              <i />
              <i />
            </span>
            <span>{open ? 'Close' : estate.label}</span>
          </button>
          <a href="/" className={`${styles.estateLogo} ${estate.logoShown || open ? styles.estateLogoOn : ''}`}>
            M Prime
          </a>
          <a href={estate.link.href} className={styles.estateLink}>
            {estate.link.label}
          </a>
        </header>
        {menu}
      </>
    );
  }

  return (
    <>
      <header className={`${styles.nav} ${tone === 'dark' && !open ? styles.navDark : ''} ${scrolled ? styles.navScrolled : ''}`}>
        <a href="/" className={styles.logo}>
          M Prime Interiors
        </a>
        <div className={styles.right}>
          <nav className={styles.links} aria-label="Main">
            {LINKS.map((l) => (
              <a key={l.href} href={l.href} aria-current={l.href === current ? 'page' : undefined} className={l.href === current ? styles.here : undefined}>
                {l.label}
              </a>
            ))}
          </nav>
          <button type="button" className={`${styles.menuBtn} ${open ? styles.menuBtnOpen : ''}`} onClick={() => setOpen((o) => !o)} aria-label={open ? 'Close menu' : 'Menu'} aria-expanded={open} aria-controls="side-menu">
            <i />
            <i />
          </button>
        </div>
      </header>
      {menu}
    </>
  );
}
