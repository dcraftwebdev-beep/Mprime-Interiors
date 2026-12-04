import { useEffect, useState } from 'react';
import styles from './standalone.module.css';
import { SITE_MENU } from './siteLinks';
import SiteLink from './SiteLink';
import SiteNav from '../SiteNav';

// side menu: every page, in the same order as the site's own menu
const MENU = SITE_MENU;

type Estate = { label: string; link: { href: string; label: string }; logoShown: boolean; onLight?: boolean };

/**
 * Header shared by the standalone pages. `tone` is the page surface, so the text stays readable.
 * `estate` switches to the slim residence-site bar: menu and a label on the left, the wordmark in the middle
 * (shown when `logoShown`), one link on the right; the side menu then opens from the left.
 */
export default function NavBar({ tone, current, estate }: { tone: 'light' | 'dark'; current: string; estate?: Estate }) {
  const [open, setOpen] = useState(false);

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
            <SiteLink key={l.href} href={l.href} tabIndex={open ? 0 : -1} aria-current={l.href === current ? 'page' : undefined}>
              <small>{String(i + 1).padStart(2, '0')}</small>
              {l.label}
            </SiteLink>
          ))}
        </nav>
        <a className={styles.menuMail} href="mailto:mprimearchitects@gmail.com" tabIndex={open ? 0 : -1}>
          mprimearchitects@gmail.com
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

  // every other page: the site-wide header and menu, the same as on the Projects page
  return <SiteNav tone={tone} />;
}
