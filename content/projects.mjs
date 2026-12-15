// Single source of truth for the M Prime Interiors project list.
// Used by the Next pages (TypeScript, allowJs) and the build scripts.
// Project imagery: free Pexels photos and videos (see brand/asset-credits.md), all copy is placeholder.

export const KEY_LABEL = { branding: 'Residential', digital: 'Commercial', motion: 'Hospitality', experiment: 'Styling' };
export const DESCRIPTION = { branding: 'Residential Interior', digital: 'Commercial Interior', motion: 'Hospitality Interior', experiment: 'Interior Styling' };
const TYPE_LABEL = { branding: 'home', digital: 'workspace', motion: 'hospitality space', experiment: 'styled interior' };

// One palette for every project page: the home hero's light pink (same pink as the loader screen).
// Only the content changes per project, never the colours.
export const THEMES = [{ bg: '#efded9', light: false }];

// the last 7 of each pool are M Prime's own interiors (public/assets/interiors)
export const POOL = { card: 15, wide: 15, square: 15, tall: 13, land: 13 };
// light web copies of the films (30 fps, no sound, about a third of the size) so they start quickly
export const VIDEOS = ['/dummy/video-2-web.mp4', '/dummy/video-3-web.mp4', '/dummy/video-4-web.mp4'];
export const MODELS = ['/assets/models/home/chair.glb', '/assets/models/home/table-3.glb', '/assets/models/home/pillows.glb'];

// slug, title, client, category key, city, sq ft, weeks, season, year
const BASE = [
  ['kaveri-residence', 'Kaveri Residence', 'The Kaveri Family', 'branding', 'Coimbatore', 3200, 22, 'Spring', 2025],
  ['anand-villa', 'Anand Villa', 'Anand and Priya', 'branding', 'Chennai', 4100, 28, 'Winter', 2024],
  ['lotus-court-apartment', 'Lotus Court Apartment', 'Meera Raman', 'branding', 'Coimbatore', 1850, 14, 'Summer', 2025],
  ['mehta-penthouse', 'Mehta Penthouse', 'Rohan Mehta', 'branding', 'Bengaluru', 3600, 26, 'Autumn', 2024],
  ['sundaram-house', 'Sundaram House', 'The Sundaram Family', 'branding', 'Madurai', 2750, 20, 'Spring', 2024],
  ['green-arc-duplex', 'Green Arc Duplex', 'Nisha and Arjun', 'branding', 'Madurai', 3050, 24, 'Monsoon', 2025],
  ['palm-grove-villa', 'Palm Grove Villa', 'Dev Kumar', 'branding', 'Chennai', 5200, 32, 'Winter', 2025],
  ['rosewood-residence', 'Rosewood Residence', 'Lakshmi Narayanan', 'branding', 'Coimbatore', 2400, 18, 'Summer', 2023],
  ['atrium-office', 'Atrium Office', 'Atrium Advisory', 'digital', 'Chennai', 7800, 30, 'Autumn', 2024],
  ['brightline-studio', 'Brightline Studio', 'Brightline Creative', 'digital', 'Bengaluru', 4200, 16, 'Spring', 2025],
  ['cedar-clinic', 'Cedar Clinic', 'Dr. Kavitha Rao', 'digital', 'Chennai', 2900, 15, 'Summer', 2024],
  ['northfield-showroom', 'Northfield Showroom', 'Northfield Furniture', 'digital', 'Coimbatore', 6400, 24, 'Winter', 2024],
  ['vertex-coworking', 'Vertex Co-working', 'Vertex Spaces', 'digital', 'Bengaluru', 9500, 34, 'Monsoon', 2025],
  ['halden-law-chambers', 'Halden Law Chambers', 'Halden and Partners', 'digital', 'Chennai', 3300, 17, 'Autumn', 2023],
  ['ivory-dental-care', 'Ivory Dental Care', 'Ivory Dental Group', 'digital', 'Madurai', 2100, 12, 'Spring', 2024],
  ['orbit-fintech-floor', 'Orbit Fintech Floor', 'Orbit Payments', 'digital', 'Bengaluru', 8800, 30, 'Summer', 2025],
  ['saffron-table', 'Saffron Table', 'Saffron Hospitality', 'motion', 'Madurai', 3900, 19, 'Winter', 2024],
  ['monsoon-cafe', 'Monsoon Cafe', 'Monsoon Coffee Co', 'motion', 'Coimbatore', 1700, 10, 'Monsoon', 2025],
  ['tamarind-boutique-hotel', 'Tamarind Boutique Hotel', 'Tamarind Stays', 'motion', 'Madurai', 14500, 44, 'Autumn', 2024],
  ['lumen-lounge', 'Lumen Lounge', 'Lumen Entertainment', 'motion', 'Chennai', 5600, 23, 'Spring', 2025],
  ['copper-kettle-bistro', 'Copper Kettle Bistro', 'Kettle and Co', 'motion', 'Bengaluru', 2600, 13, 'Summer', 2023],
  ['autumn-showhome', 'Autumn Showhome', 'Greenfield Developers', 'experiment', 'Coimbatore', 2200, 6, 'Autumn', 2025],
  ['festive-living-edit', 'Festive Living Edit', 'Private Client', 'experiment', 'Chennai', 1400, 4, 'Winter', 2024],
  ['minimal-bedroom-edit', 'Minimal Bedroom Edit', 'Private Client', 'experiment', 'Coimbatore', 650, 3, 'Spring', 2025],
];

const KIND = {
  branding: {
    line: 'We planned the home around how the family actually lives, balancing warm natural materials with calm, uncluttered storage.',
    services: ['Space Planning', 'Interior Design', 'Custom Furniture', 'Styling'],
    scope: ['Space planning and zoning', 'Living, dining and kitchen design', 'Bedrooms and wardrobe joinery', 'Lighting and electrical layout', 'Furniture and soft furnishings', 'Final styling and handover'],
    zones: 7,
  },
  digital: {
    line: 'We shaped the floor around daily workflow, pairing durable finishes with a welcoming, well lit experience for staff and visitors.',
    services: ['Space Planning', 'Interior Design', 'Joinery and Fit-out', 'Lighting Design'],
    scope: ['Workflow and space planning', 'Reception and client areas', 'Workstations and meeting rooms', 'Acoustic and lighting design', 'Custom joinery and fit-out', 'Branding touches and signage'],
    zones: 9,
  },
  motion: {
    line: 'We designed the guest journey from entrance to table, layering soft light, tactile materials and a clear sense of place.',
    services: ['Concept Design', 'Interior Design', 'Lighting Design', 'Furniture Sourcing'],
    scope: ['Concept and guest journey', 'Seating and layout design', 'Bar, counter and service areas', 'Mood lighting scheme', 'Furniture and fixture sourcing', 'Opening day styling'],
    zones: 6,
  },
  experiment: {
    line: 'We curated furniture, textiles and accessories to refresh the space without touching the structure.',
    services: ['Interior Styling', 'Furniture Curation', 'Soft Furnishings'],
    scope: ['Colour and material palette', 'Furniture curation', 'Soft furnishings and rugs', 'Art and accessories', 'On site styling day', 'Photography ready finish'],
    zones: 3,
  },
};

const STAGE_TEXT = {
  concept: (p) => `We began with a walkthrough of the ${p.typeLabel} and a long conversation about how ${p.client} wants to use it. Moodboards, material samples and a first colour story set the direction before a single line was drawn.`,
  design: (p) => `Plans, elevations and 3D views turned the idea into a buildable design for the ${p.sqft.toLocaleString('en-IN')} sq ft layout. Every joinery detail, light point and finish was reviewed with ${p.client} before sign off.`,
  materials: () => 'We sourced stone, timber, fabrics and fittings from trusted suppliers, approving samples in the real light of the space. A clear bill of quantities kept the budget and the schedule honest.',
  build: (p) => `Our site team coordinated every trade over ${p.weeks} weeks, with weekly progress updates and a detailed snag list at the end. The ${p.typeLabel} was styled, cleaned and handed over ready to use.`,
};

const hash = (s) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

export const PROJECTS = BASE.map(([slug, title, client, key, city, sqft, weeks, season, year], idx) => {
  const kind = KIND[key];
  const theme = THEMES[idx % THEMES.length];
  const p = {
    idx, slug, title, client, key, city, sqft, weeks, season, year,
    typeLabel: TYPE_LABEL[key],
    category: KEY_LABEL[key],
    description: DESCRIPTION[key],
    bg: theme.bg,
    light: theme.light,
    model: MODELS[idx % MODELS.length],
    words: [KEY_LABEL[key], 'Interior'],
    date: `${season}, ${year}`,
    services: kind.services,
    scope: kind.scope,
    deliverables: ['Concept moodboards', '3D renders', 'Working drawings', 'Bill of quantities', 'Site supervision and handover'],
    zones: kind.zones,
    link: `/projects/${slug}/`,
  };
  p.overview = `${title} is a ${sqft.toLocaleString('en-IN')} sq ft ${p.typeLabel} in ${city}, designed for ${client}. ${kind.line}`;
  p.stages = [
    { n: '01', title: 'Concept and Moodboards', text: STAGE_TEXT.concept(p) },
    { n: '02', title: 'Design Development', text: STAGE_TEXT.design(p) },
    { n: '03', title: 'Materials and Procurement', text: STAGE_TEXT.materials(p) },
    { n: '04', title: 'Build and Handover', text: STAGE_TEXT.build(p) },
  ];
  p.outcome = `${title} was handed over on schedule after ${weeks} weeks. ${client} now has a ${p.typeLabel} that feels calm, works hard every day and still has room to grow.`;
  p.stats = [
    ['Area', `${sqft.toLocaleString('en-IN')} sq ft`],
    ['Duration', `${weeks} weeks`],
    ['Zones', String(kind.zones)],
    ['Handover', p.date],
  ];
  p.h = hash(slug);
  // the client's review on their page (placeholder words and film: swap for the client's own before launch)
  p.review = {
    quote: `From the first sketch to the day we moved in, M Prime made it easy. We saw every room in 3D before a single wall changed, and the finished ${p.typeLabel} looks exactly like it, only better.`,
    by: client,
    role: `${title}, ${city}`,
    video: VIDEOS[p.h % VIDEOS.length],
  };
  return p;
});

export const bySlug = (slug) => PROJECTS.find((p) => p.slug === slug);
export const nextOf = (p) => PROJECTS.filter((q) => q.key !== 'experiment')[(PROJECTS.filter((q) => q.key !== 'experiment').indexOf(p) + 1) % PROJECTS.filter((q) => q.key !== 'experiment').length] || PROJECTS[(p.idx + 1) % PROJECTS.length];

/** dummy image path: kind is a POOL key, p.h and k spread the picks across projects */
// the lighter webp copies (public/dummy/d/); phones swap to public/dummy/m/ through window.__mpSrc (curtain.js)
export const pic = (p, kind, k = 0) => `/dummy/d/${kind}-${((p.h + k * 3) % POOL[kind]) + 1}.webp`;
export const SIZE = { card: [1024, 538], wide: [1280, 720], square: [800, 800], tall: [600, 800], land: [1200, 800] };
export const vid = (p, k = 0) => VIDEOS[(p.h + k) % VIDEOS.length];

/** the `projects = [...]` script every page embeds (the engine reads window.projects) */
export function projectsScript() {
  const items = PROJECTS.map((p) => ({
    project: {
      '0internal_or_external': '1',
      ID: String(1000 + p.idx),
      title: p.title,
      link: p.link,
      description: p.description,
      bg_color: p.bg,
      light_mode: p.light,
      project_grid_category: [p.key],
      project_grid_file: false,
    },
    '0internal': { or: { external: 1 } },
    external: { project: { categories: '', description: '', name: '', url: '' } },
    images: [{ name: `${p.slug}-card`, image: pic(p, 'card'), image_size: SIZE.card, type: 'image', position: { x: 0, y: 0, z: 0 } }],
    videos: false,
    models: false,
  }));
  return `\nprojects = ${JSON.stringify(items)}\n`;
}

// Each client has a page of its own on Our Clients: /clients/<client name>/, e.g. /clients/the-kaveri-family/
export const clientSlug = (p) => String(p.client).toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
export const clientLink = (p) => `/clients/${clientSlug(p)}/`;
export const byClient = (slug) => PROJECTS.find((p) => clientSlug(p) === slug);
