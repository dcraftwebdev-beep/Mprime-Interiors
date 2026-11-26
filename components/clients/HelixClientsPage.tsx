import HelixRibbonHero, { type HelixProject } from '../ui/helix-ribbon-hero';
import NavBar from '../standalone/NavBar';
import { CLIENTS } from './clientData';
import SketchToSpace from './SketchToSpace';
import { PROJECT_BG, PROJECT_INK, ProjectGround } from '../standalone/ProjectLook';

/**
 * Our Clients, as a scroll story: the headline and a small picture land on the site's cream; scrolling pulls the two
 * lines apart while a ribbon of the clients' rooms spins up through the screen, then six of them settle into a
 * captioned grid. The site's own header sits on top.
 *
 * The pictures are the studio's own interiors, cropped to 3:2 (public/assets/clients/ribbon-01..12.webp).
 * The earlier Our Clients floor is kept in components/clients/ClientsPage.tsx.
 */
const PAPER = PROJECT_BG;
const INK = PROJECT_INK;
const BRONZE = PROJECT_INK;

const projects: HelixProject[] = CLIENTS.slice(0, 12).map((c, i) => ({
  src: '/assets/clients/ribbon-' + String(i + 1).padStart(2, '0') + '.webp',
  title: c.client,
  meta: c.category + ', ' + c.city,
}));

export default function HelixClientsPage() {
  return (
    <main style={{ width: '100%', background: PAPER, position: 'relative', isolation: 'isolate' }}>
      {/* the ground of the project pages: blush with a fine grain (components/standalone/ProjectLook) */}
      <ProjectGround />
      {/* the headline as a project page's title: the first line in serif italic, the second in sans capitals */}
      <style jsx global>{`
        .clients-page h1.hrh-line { font-style: italic; letter-spacing: -0.0167em; }
        .clients-page div.hrh-line { font-family: 'Hanken Grotesk', system-ui, sans-serif; letter-spacing: -0.0167em; }
        .clients-page .hrh-port, .clients-page .hrh-card-img { background: #e3cfc9; }
        .clients-page .hrh-bio { font-weight: 300; }
        .clients-page .hrh-cap { font-weight: 500; letter-spacing: .06em; }
      `}</style>
      <NavBar tone="light" current="/clients/" />
      <HelixRibbonHero
        greeting="Interiors made"
        name="for our clients"
        portrait="/assets/clients/ribbon-02.webp"
        portraitAlt="A kitchen designed by M Prime Interiors"
        portraitWidth={2.6}
        projects={projects}
        nav={false}
        topInset={96}
        count={'( ' + CLIENTS.length + ' clients )'}
        bio="Families, founders and hosts across Tamil Nadu and Bengaluru who trusted us with the rooms they live, work and welcome guests in."
        scrollHint="Scroll to see their spaces"
        background="transparent"
        foreground={INK}
        accent={BRONZE}
      />
      {/* under the ribbon: each room as its concept sketch and as it was finished, with a divider to drag */}
      <SketchToSpace />
    </main>
  );
}
