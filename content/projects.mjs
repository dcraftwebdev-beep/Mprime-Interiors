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

// Each project page tells one real-feeling story in four chapters (it was four process stages): what the client
// told us, what we found on site, how we solved it, and the day it was handed over. Placeholder stories, like the rest
// of the copy here: swap in each client's own story before launch. A few stories per kind, picked by the slug.
const CHAPTERS = {
  branding: ['What they told us', 'What we found', 'How we solved it', 'The day they moved in'],
  digital: ['What they told us', 'What we found', 'How we solved it', 'Opening day'],
  motion: ['What they told us', 'What we found', 'How we solved it', 'Opening night'],
  experiment: ['What they told us', 'What we found', 'How we solved it', 'The reveal'],
};

const STORIES = {
  branding: [
    (p) => [
      `"Two kids, a grandmother and a dog. We want a home that does not fall apart on a Tuesday." That was ${p.client} on our first call.`,
      `The plan looked generous on paper. But the kitchen faced west and turned into an oven by 3 pm, and the bathroom nearest the grandmother's room had a step at the door. Nobody had noticed, because nobody had watched the house through a whole day.`,
      `We swapped the kitchen and the dining room, so the hot wall now holds the pantry, and added deep timber louvres outside. The step went, the bathroom floor was relaid to slope gently to the drain, and a grab rail went exactly where her hand reached for the wall.`,
      `Handover came after ${p.weeks} weeks. A month later the grandmother called us herself. Not about the design: she wanted us to know she makes her own tea again, without asking anyone for help.`,
    ],
    (p) => [
      `"I work from home, and I have started to hate my home." ${p.client} said it half joking, in a flat where the dining table was the office, the laundry rack and the homework desk.`,
      `There was room for everything, just not in the right places. A long corridor was dead space, the balcony had become a store room, and the best morning light fell on a wall of wardrobes.`,
      `We moved the wardrobes and gave that light to a small study with a sliding door. The corridor became a run of shallow cupboards that swallowed the clutter, and the balcony went back to being a place to sit with a cup of coffee.`,
      `"At seven I close the study door, and I am home," ${p.client} told us. That one sentence was the whole brief. It took ${p.weeks} weeks to get there.`,
    ],
    (p) => [
      `${p.client} came with a folder of two hundred saved photos and one worry: "Everything we like is white, and we live with the monsoon in ${p.city}."`,
      `The worry was right. The old plaster was hiding damp at the base of the walls, and the first sample of the pale oak they loved swelled within a week in the site's humidity.`,
      `We fixed the damp first, the work nobody sees and everybody feels. Then we moved to a lime plaster that breathes and a teak veneer bleached to the colour of their photos, and tested both on site through three weeks of rain before ordering.`,
      `Two monsoons on, the walls are clean and every door still closes. "It looks like the photos," ${p.client} says, "but it actually works here."`,
    ],
  ],
  digital: [
    (p) => [
      `"Our people come in two days a week, and leave by lunch." ${p.client} wanted to know why the floor felt empty even when it was full.`,
      `We spent a working day just watching. Calls were taken in the stairwell because the meeting rooms were booked by one person at a time, the air conditioning was set for the server room, and storage had taken the best window seats.`,
      `We turned one oversized boardroom into six small call rooms, split the cooling into zones, and gave the windows back to people. The storage moved to the core of the floor, where nobody wanted to sit anyway.`,
      `A few months after opening, ${p.client} told us people had started booking desks for Fridays. Nobody had asked them to.`,
    ],
    (p) => [
      `"People who come to us are already anxious before they sit down." ${p.client} wanted visitors to feel calmer from the moment the door opens.`,
      `The waiting area looked straight down the corridor into the rooms, so every conversation carried. The reception counter was so tall that older visitors could not see the person behind it.`,
      `We turned the waiting area away from the corridor, lined the rooms with acoustic panels, lowered half the counter to seated height, and replaced the white tube lights with warm, even light.`,
      `"People stopped asking how long they will have to wait, and started asking where the chairs are from," ${p.client} told us a few weeks in.`,
    ],
    (p) => [
      `${p.client} had ${p.weeks} weeks, an opening date that could not move, and a landlord who allowed no noisy work after 6 pm.`,
      `When the old ceiling came down, the ducts behind it did not match a single drawing, and the floor fell almost 40 mm from one side of the room to the other.`,
      `We built all the joinery in our workshop while the site was being prepared, levelled the floor with a raised system that also carries the cabling, and split the site work into two quiet shifts that kept the neighbours on our side.`,
      `The team moved in on the Monday they had planned for a year earlier. The landlord asked for our number.`,
    ],
  ],
  motion: [
    (p) => [
      `"People take one photo and leave." ${p.client} wanted guests who stay for a second round.`,
      `The room was beautiful from the door and uncomfortable everywhere else: hard chairs, one bright light for the whole space, and a kitchen pass that put the clatter right beside the best tables.`,
      `We moved the pass, added booths with backs you can lean into, and layered the light so every table sits in its own warm pool. Before opening, our team sat in every single seat for an evening.`,
      `Guests now linger well past their first order, ${p.client} tells us. The photos still happen, just later in the evening.`,
    ],
    (p) => [
      `${p.client} wanted the place to feel like ${p.city}, without a single cliche on the walls.`,
      `Everything local we found first was either fragile, unsafe to clean every night, or impossible to replace once it broke.`,
      `We worked with craftspeople near ${p.city} on pieces made for daily service: handmade tiles that take a mop, brass that ages well, and cane panels framed so a broken one can be swapped in an hour.`,
      `On opening night a guest asked which pieces were antiques. None of them were. All were made that season, a few streets away.`,
    ],
    (p) => [
      `"We open in ${p.weeks} weeks, whatever happens." ${p.client} had already printed the invitations.`,
      `Halfway through, the imported light fittings were held at the port with no release date, and the whole electrical layout depended on them.`,
      `We redrew the lighting around fittings we could get within a week, kept the original mood by testing them on site at night, and reordered the trades so painting and joinery carried on while the wiring waited.`,
      `The doors opened on the printed date. The imported lights arrived two months later, and ${p.client} decided to keep ours.`,
    ],
  ],
  experiment: [
    (p) => [
      `"We rent. We cannot drill a single hole." ${p.client} wanted a new home without touching the old one.`,
      `White walls, tube lights, and furniture bought in a hurry in the first week: nothing matched in height, colour or mood, so the rooms never felt finished.`,
      `We kept the two pieces they loved, sold three, and built each room around a large rug, floor lamps instead of ceiling light, and art on leaning shelves. Curtains did the rest.`,
      `It took ${p.weeks} weeks and no landlord's permission. "Friends ask when we renovated," ${p.client} says.`,
    ],
    (p) => [
      `${p.client} needed the space ready for photographs and visitors in ${p.weeks} weeks.`,
      `The rooms photographed flat. One colour on every wall and furniture pushed against them made the space look far smaller than its ${p.sqft.toLocaleString('en-IN')} sq ft.`,
      `We pulled the furniture off the walls, added one deep colour, layered textures from linen to jute, and set up every corner for the camera and for the person standing in it.`,
      `The first visitor asked how big it was. That is exactly the question you want.`,
    ],
  ],
};

function storyOf(p) {
  const bank = STORIES[p.key];
  const text = bank[p.h % bank.length](p);
  return CHAPTERS[p.key].map((title, i) => ({ n: String(i + 1).padStart(2, '0'), title, text: text[i] }));
}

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
  p.outcome = `${title} was handed over on schedule after ${weeks} weeks. ${client} now has a ${p.typeLabel} that feels calm, works hard every day and still has room to grow.`;
  p.stats = [
    ['Area', `${sqft.toLocaleString('en-IN')} sq ft`],
    ['Duration', `${weeks} weeks`],
    ['Zones', String(kind.zones)],
    ['Handover', p.date],
  ];
  p.h = hash(slug);
  // the story, in four chapters (kept as p.stages, the name the page reads)
  p.stages = storyOf(p);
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
