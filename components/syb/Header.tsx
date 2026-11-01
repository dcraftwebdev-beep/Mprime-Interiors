import styles from './syb.module.css';

/** Logo left, four round buttons right, the way the reference page lays out its header. */
export default function Header({ tone }: { tone: 'dark' | 'light' }) {
  return (
    <header className={`${styles.header} ${tone === 'light' ? styles.light : ''}`}>
      <a href="/" className={styles.logo} aria-label="M Prime Interiors">
        <svg viewBox="0 0 40 32" width="34" height="27" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round">
          <path d="M33 5H12a6 6 0 0 0 0 11h16a6 6 0 0 1 0 11H6" />
        </svg>
      </a>
      <nav className={styles.btns} aria-label="Main">
        <a href="/contact/" className={`${styles.btn} ${styles.accent}`} aria-label="Contact">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M4 4h16v12H9l-5 4z" /></svg>
        </a>
        <a href="/work/" className={styles.btn} aria-label="Work">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M4 9h4l5-4v14l-5-4H4z" /></svg>
        </a>
        <a href="/process/" className={styles.btn} aria-label="Process">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><circle cx="12" cy="8" r="3.5" /><path d="M5 20a7 7 0 0 1 14 0z" /></svg>
        </a>
        <a href="/" className={styles.btn} aria-label="Index">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><circle cx="6" cy="6" r="2.4" /><circle cx="18" cy="6" r="2.4" /><circle cx="6" cy="18" r="2.4" /><circle cx="18" cy="18" r="2.4" /></svg>
        </a>
      </nav>
    </header>
  );
}
