import styles from './standalone.module.css';

const LINKS = [
  { href: '/', label: 'Index' },
  { href: '/projects/', label: 'Projects' },
  { href: '/process/', label: 'Process' },
  { href: '/work/', label: 'Work' },
  { href: '/symphony-of-spaces/', label: 'Symphony of Spaces' },
  { href: '/gravity/', label: 'Gravity' },
  { href: '/contact/', label: 'Contact' },
];

/** Header shared by the standalone pages. `tone` is the page surface, so the text stays readable. */
export default function NavBar({ tone, current }: { tone: 'light' | 'dark'; current: string }) {
  return (
    <header className={`${styles.nav} ${tone === 'dark' ? styles.navDark : ''}`}>
      <a href="/" className={styles.logo}>
        M Prime Interiors
      </a>
      <nav className={styles.links} aria-label="Main">
        {LINKS.map((l) => (
          <a key={l.href} href={l.href} aria-current={l.href === current ? 'page' : undefined} className={l.href === current ? styles.here : undefined}>
            {l.label}
          </a>
        ))}
      </nav>
    </header>
  );
}
