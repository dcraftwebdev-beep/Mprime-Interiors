import Link from 'next/link';
import ImageCompare from '../ui/image-compare';
import styles from './sketchToSpace.module.css';
import { RiseText, usePeel } from '../standalone/ProjectLook';

/**
 * "From sketch to space", on the Our Clients page under the ribbon: each card is a room as the first concept sketch and
 * as it was finished, with a divider to drag between the two (components/ui/image-compare.tsx). The cards follow the
 * Projects page's cards: the picture, then the name and the kind of space, the arrow on the right and a fine rule below.
 *
 * The sketches are drawn from the finished photographs (public/assets/clients/compare/, made with sharp), so the two
 * line up exactly; the Residence pair is the same view by day and by night.
 */
export const CARDS: { name: string; meta: string; labels: [string, string]; before: string; after: string; alt: string[]; href: string; project?: string; ratio: string }[] = [
  {
    name: 'The Residence',
    meta: 'Day and night',
    labels: ['Day', 'Night'] as [string, string],
    before: '/assets/clients/compare/residence-day.jpg',
    after: '/assets/clients/compare/residence-night.jpg',
    alt: ['The Residence at dusk, with olive trees and the sea beyond', 'The Residence at night, lit from within'],
    href: '/',
    ratio: '16 / 9',
  },
  {
    name: 'Kaveri Residence',
    meta: 'Kitchen, Coimbatore',
    labels: ['Concept', 'Finished'] as [string, string],
    before: '/assets/clients/compare/kitchen-sketch.jpg',
    after: '/assets/clients/compare/kitchen-finished.jpg',
    alt: ['Concept sketch of a kitchen with a travertine island', 'The finished kitchen in travertine and walnut'],
    href: '/clients/the-kaveri-family/',
    project: 'kaveri-residence',
    ratio: '3 / 2',
  },
  {
    name: 'Anand Villa',
    meta: 'Living room, Chennai',
    labels: ['Concept', 'Finished'] as [string, string],
    before: '/assets/clients/compare/living-sketch.jpg',
    after: '/assets/clients/compare/living-finished.jpg',
    alt: ['Concept sketch of a living room with a low sofa', 'The finished living room with a low cream sofa and a stone table'],
    href: '/clients/anand-and-priya/',
    project: 'anand-villa',
    ratio: '3 / 2',
  },
  {
    name: 'Mehta Penthouse',
    meta: 'Bedroom, Bengaluru',
    labels: ['Concept', 'Finished'] as [string, string],
    before: '/assets/clients/compare/bedroom-sketch.jpg',
    after: '/assets/clients/compare/bedroom-finished.jpg',
    alt: ['Concept sketch of a bedroom facing a garden', 'The finished bedroom in linen and warm wood'],
    href: '/clients/rohan-mehta/',
    project: 'mehta-penthouse',
    ratio: '3 / 2',
  },
];

export default function SketchToSpace() {
  usePeel();
  return (
    <section className={styles.section} aria-labelledby="sketch-to-space">
      {/* the head, as on a project page: the two-part title, then the overview row */}
      <header className={styles.head}>
        <h2 id="sketch-to-space" className={styles.titles}>
          <RiseText className={styles.serifLine} text="Before & after/" />
          <RiseText className={styles.sansLine} text="From sketch to space" />
        </h2>
        <div className={styles.overview}>
          <div dom2webgl="c:TextReveal" style={{ visibility: 'visible' }} suppressHydrationWarning>
            <h3 className={styles.label}>Overview</h3>
            <p className={styles.big}>Every room begins as a few lines on paper. Drag across each picture to see where it started and how it was finished.</p>
          </div>
          <div>
            <h3 className={styles.label}>Your room</h3>
            <p className={styles.list}>Upload a photo and see it designed by AI in about a minute.</p>
            {/* Design Your Space is a page of the 3D site, so it loads in full */}
            <a className={styles.cta} href="/design-your-space/">
              Try it with your own room
              <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M.4 2.6l13.8 13.8H1.5v3.2h18.1V1.5h-3.2v12.7L2.6.4.4 2.6z" /></svg>
            </a>
          </div>
        </div>
      </header>
      <div className={styles.grid}>
        {CARDS.map((c, i) => (
          <article key={c.name} className={`${styles.card} ${i === 0 ? styles.wide : ''}`}>
            <div data-peel="" data-liquid="">
            <ImageCompare
              before={<img src={c.before} alt={c.alt[0]} loading="lazy" draggable={false} />}
              after={<img src={c.after} alt={c.alt[1]} loading="lazy" draggable={false} />}
              labels={c.labels}
              label={`${c.name}: ${c.labels[0].toLowerCase()} and ${c.labels[1].toLowerCase()}`}
              aspectRatio={c.ratio}
              defaultPosition={i === 0 ? 50 : 55}
            />
            </div>
            <CardLink className={styles.info} href={c.href}>
              <span className={styles.text}>
                <span className={styles.name}>{c.name}</span>
                <span className={styles.meta}>{c.meta}</span>
              </span>
              <svg className={styles.arrow} viewBox="0 0 20 20" aria-hidden="true">
                <path d="M.4 2.6l13.8 13.8H1.5v3.2h18.1V1.5h-3.2v12.7L2.6.4.4 2.6z" />
              </svg>
              <span className={styles.rule} aria-hidden="true" />
            </CardLink>
          </article>
        ))}
      </div>
    </section>
  );
}

/** the client pages open through the Next router (no page load); the Residence (home) and the clients list (a page of
 * the 3D site) load in full */
function CardLink({ href, className, children }: { href: string; className?: string; children: React.ReactNode }) {
  if (href.startsWith('/clients/') && href !== '/clients/') return <Link className={className} href={href} data-spa="">{children}</Link>;
  return <a className={className} href={href}>{children}</a>;
}
