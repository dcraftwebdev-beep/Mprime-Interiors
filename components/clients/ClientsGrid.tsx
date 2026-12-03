import { PROJECTS, pic } from '../../content/projects.mjs';
import { PROJECT_INK } from '../standalone/ProjectLook';

/**
 * The rest of the clients on the Our Clients page, carrying on straight under the six the ribbon settles into
 * (components/ui/helix-ribbon-hero.tsx): the same three columns, gaps, 3:2 pictures and captions, so it reads as one
 * grid. Each card is the client's project as the Projects page shows it (the same card picture, content/projects.mjs
 * pic(p, 'card')) and opens that project's page.
 *
 * Plain images, lazily loaded and decoded off the main thread, so the long list scrolls without lag.
 */
const SHOWN_ABOVE = 6; // the ribbon's closing grid shows the first six clients
const ITEMS = PROJECTS.filter((p) => p.key !== 'experiment').slice(SHOWN_ABOVE);

export default function ClientsGrid() {
  return (
    <section className="cg" aria-label="More clients">
      <style jsx>{`
        /* --g is the ribbon grid's edge (its footer's side padding); gaps as in the ribbon grid: 0.9g across, 1.2g down */
        /* one row gap under the ribbon's last card: --hrh-tail is the room the ribbon leaves under its grid, --hrh-gy its row gap */
        .cg { --g: var(--hrh-g, 32px); position: relative; margin-top: calc(var(--hrh-gy, 38px) - var(--hrh-tail, 0px)); padding: 0 var(--g) clamp(48px, 7vw, 100px); color: ${PROJECT_INK}; }
        .cg__list { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--hrh-gy, calc(var(--g) * 1.2)) var(--hrh-gx, calc(var(--g) * 0.9)); margin: 0; padding: 0; list-style: none; }
        .cg__card { display: block; color: inherit; text-decoration: none; }
        .cg__pic { position: relative; overflow: hidden; aspect-ratio: 3 / 2; background: #e3cfc9; }
        .cg__pic img { display: block; width: 100%; height: 100%; object-fit: cover; transform: scale(1.001); transition: transform 0.9s cubic-bezier(0.16, 1, 0.3, 1); }
        .cg__card:hover .cg__pic img, .cg__card:focus-visible .cg__pic img { transform: scale(1.045); }
        .cg__cap { display: flex; justify-content: space-between; gap: 12px; padding-top: 10px; font: 500 12px/1 'Hanken Grotesk', system-ui, sans-serif; letter-spacing: 0.08em; text-transform: uppercase; }
        .cg__cap span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }
        .cg__cap span:last-child { opacity: 0.6; }
        @media (max-width: 719px) {
                    .cg__list { grid-template-columns: repeat(2, minmax(0, 1fr)); }
          .cg__cap { flex-direction: column; justify-content: flex-start; gap: 6px; }
        }
      `}</style>
      <ul className="cg__list">
        {ITEMS.map((p) => (
          <li key={String(p.slug)}>
            <a className="cg__card" href={String(p.link)}>
              <div className="cg__pic">
                <img src={pic(p, 'card')} alt={String(p.title)} width={1024} height={683} loading="lazy" decoding="async" />
              </div>
              <div className="cg__cap">
                <span>{String(p.client)}</span>
                <span>{String(p.category)}, {String(p.city)}</span>
              </div>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
