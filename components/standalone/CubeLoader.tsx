import styles from './cube.module.css';

/** The site's loader: the M PRIME letter cube rotating on pink. `leaving` fades it out. */
export default function CubeLoader({ leaving }: { leaving: boolean }) {
  return (
    <div className={`${styles.loader} ${leaving ? styles.out : ''}`} role="progressbar" aria-label="Loading" data-own-loader="">
      <div className={styles.wrap}>
        <div className={styles.cube}>
          {['M', 'P', 'R', 'I', 'M', 'E'].map((l, i) => (
            <div key={i}>{l}</div>
          ))}
        </div>
      </div>
    </div>
  );
}
