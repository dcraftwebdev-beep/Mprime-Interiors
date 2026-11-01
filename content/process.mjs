// The M Prime Interiors process, shown on /process/ as the project list, with one inner page per step (/process/<slug>/).
// The engine leaves the 'experiment' key out of the All count, so only three filter keys are used and the fourth pill is hidden.
// `key` reuses the engine's filter keys: branding, digital, motion (labels are FILTERS below).
import { SIZE, pic, vid } from './projects.mjs';

export const FILTERS = ['Discover', 'Design', 'Build and deliver', ''];
export const TITLE = 'Our Process';
export { SIZE, pic, vid };

const MODELS = ['/assets/models/home/chair.glb', '/assets/models/home/table-3.glb', '/assets/models/home/pillows.glb'];

const RAW = [
  {
    slug: 'first-conversation', key: 'branding', phase: 'Discover', when: 'Week 1', title: 'First conversation', bg: '#efded9', ink: '#2b2523',
    short: 'We listen to how you live, your budget and your timeline.',
    overview: 'Every project starts with a relaxed conversation, on a call or over coffee. We listen to how you live, what is not working today and what you want each room to feel like, then agree a budget range and a realistic timeline.',
    services: ['Needs discussion', 'Budget guidance', 'Timeline planning'],
    scope: ['Understanding your household or team', 'Reviewing your wish list and references', 'Agreeing a budget range', 'Outlining a realistic timeline', 'Explaining how we work and what we charge', 'Agreeing the next step'],
    deliverables: ['A written summary of the brief', 'An indicative budget range', 'A draft timeline', 'A clear fee proposal'],
    stages: [
      ['Listen', 'We ask about daily routines, family or team, hobbies, storage needs and the things you love about your current space.'],
      ['Reference', 'You share photos, boards and rooms you admire. We note what you keep returning to, and what you never want to see.'],
      ['Scope', 'We agree which rooms are in and out, what must be kept and where the budget should go furthest.'],
      ['Proposal', 'You receive a short written proposal with fees, stages and dates, so there are no surprises later.'],
    ],
    outcome: 'You leave the first conversation with a shared brief, a budget range and a clear idea of what happens next.',
    stats: [['Length', '45 minutes'], ['Cost', 'Free'], ['Format', 'Call or visit'], ['Result', 'Written brief']],
    facts: [['Phase', 'Discover'], ['When', 'Week 1'], ['Where', 'Call or in person'], ['You provide', 'Wish list and references']],
  },
  {
    slug: 'site-visit-and-measure', key: 'branding', phase: 'Discover', when: 'Week 1', title: 'Site visit and measure', bg: '#e6ddd3', ink: '#2b2523',
    short: 'We visit, measure every room and note light, storage and services.',
    overview: 'We visit the space with a laser measure and a notebook. Every wall, window and door is measured, and we record the light through the day, existing services, structure and anything that will shape the design.',
    services: ['Measured survey', 'Light study', 'Services review'],
    scope: ['Measuring every room and opening', 'Recording ceiling heights and levels', 'Noting electrical, plumbing and AC points', 'Studying daylight at different hours', 'Photographing the space in detail', 'Checking society or landlord rules'],
    deliverables: ['As built measured drawings', 'A photo record of the site', 'A list of constraints and opportunities', 'A services marked plan'],
    stages: [
      ['Measure', 'Every room is measured twice and drawn to scale, so the design is based on real dimensions and not guesses.'],
      ['Observe', 'We note how light moves through the home, where the views are and which corners stay dark.'],
      ['Inspect', 'We check walls, floors, waterproofing and services so hidden problems are found before design begins.'],
      ['Record', 'Everything is drawn up as clean plans that become the base for every later drawing.'],
    ],
    outcome: 'You receive accurate drawings of the space as it stands, and a short list of what the site makes easy and what it makes hard.',
    stats: [['Visit', '2 to 4 hours'], ['Drawings', 'Within 5 days'], ['Rooms', 'All in scope'], ['Result', 'Measured plans']],
    facts: [['Phase', 'Discover'], ['When', 'Week 1'], ['Where', 'On site'], ['You provide', 'Access and any old plans']],
  },
  {
    slug: 'concept-and-mood-boards', key: 'digital', phase: 'Design', when: 'Weeks 2 to 3', title: 'Concept and mood boards', bg: '#2b2523', ink: '#efded9',
    short: 'Materials, colours and layouts brought together in one clear direction.',
    overview: 'We turn the brief into a design direction. You see space plans, a material and colour palette, furniture ideas and mood boards that show how the home will feel, and we refine them together until the concept feels right.',
    services: ['Space planning', 'Concept design', 'Material palette'],
    scope: ['Two or three space plan options', 'Colour and material palette', 'Furniture and lighting direction', 'Mood boards for each room', 'A first budget breakdown', 'Concept review and revisions'],
    deliverables: ['Space plan options', 'Mood boards', 'Material and colour palette', 'Concept presentation'],
    stages: [
      ['Plan', 'We test different layouts so the flow, storage and furniture fit the way you actually live.'],
      ['Palette', 'Colours, woods, stones and fabrics are chosen together and checked against the light in your home.'],
      ['Style', 'Furniture, lighting and details are chosen to give each room a clear and consistent personality.'],
      ['Review', 'We walk you through the concept, listen to your reactions and refine until you are confident.'],
    ],
    outcome: 'You approve one clear direction, with a plan, a palette and a budget that all agree with each other.',
    stats: [['Duration', '2 weeks'], ['Options', '2 to 3 plans'], ['Revisions', 'Two rounds'], ['Result', 'Approved concept']],
    facts: [['Phase', 'Design'], ['When', 'Weeks 2 to 3'], ['Where', 'Studio and online'], ['You provide', 'Feedback and decisions']],
  },
  {
    slug: '3d-visualisation', key: 'digital', phase: 'Design', when: 'Weeks 3 to 5', title: '3D visualisation', bg: '#d8cbbd', ink: '#2b2523',
    short: 'Every room rendered in 3D so you see it before it is built.',
    overview: 'Before anything is built, every room is modelled and rendered in 3D. You see the real layout, finishes and lighting from several angles, so you can change a colour, a handle or a wall now instead of on site.',
    services: ['3D modelling', 'Photoreal renders', 'Working drawings'],
    scope: ['3D model of each room', 'Photoreal renders from key angles', 'Lighting and finish studies', 'Joinery and electrical drawings', 'Bill of quantities', 'Final design sign off'],
    deliverables: ['3D renders of every room', 'Working drawings', 'Joinery details', 'Bill of quantities'],
    stages: [
      ['Model', 'The approved concept is built as an accurate 3D model using the measurements from the site visit.'],
      ['Render', 'We create photoreal views with the real materials and lighting, so you can judge the finished look.'],
      ['Detail', 'Joinery, ceilings, lighting and electrical layouts are drawn so every trade works from the same plan.'],
      ['Approve', 'You review the renders and drawings, request changes and sign off before the build begins.'],
    ],
    outcome: 'You know exactly how the home will look and what it will cost, and the build team has clear drawings to follow.',
    stats: [['Duration', '2 to 3 weeks'], ['Renders', 'Every room'], ['Changes', 'Free before sign off'], ['Result', 'Signed off design']],
    facts: [['Phase', 'Design'], ['When', 'Weeks 3 to 5'], ['Where', 'Studio'], ['You provide', 'Approval of renders']],
  },
  {
    slug: 'build-and-joinery', key: 'motion', phase: 'Build and deliver', when: 'Weeks 6 to 14', title: 'Build and joinery', bg: '#efded9', ink: '#2b2523',
    short: 'Our own teams build, with custom joinery made to your drawings.',
    overview: 'Our own carpenters, electricians and painters build the design, and custom joinery is made to your drawings. Materials are ordered early and checked on arrival, so the finish matches what you approved.',
    services: ['Civil and false ceilings', 'Custom joinery', 'Electrical and lighting'],
    scope: ['Demolition and civil work', 'Electrical, plumbing and AC works', 'False ceilings and lighting points', 'Custom wardrobes, kitchen and units', 'Flooring, tiling and paint', 'Material checks on arrival'],
    deliverables: ['A weekly progress plan', 'Custom joinery', 'Completed civil and finishing works', 'Photo updates every week'],
    stages: [
      ['Prepare', 'Materials are ordered and the site is protected, with a clear schedule shared with every trade.'],
      ['Build', 'Structure, services and ceilings go in first, in the right order so nothing needs to be opened again.'],
      ['Craft', 'Joinery is made and fitted to the millimetre, then finished by hand where it matters.'],
      ['Finish', 'Flooring, paint and fittings complete the rooms, with every surface checked before the next step.'],
    ],
    outcome: 'The design is built as drawn, with quality checked at every stage and no unplanned costs.',
    stats: [['Duration', '8 to 10 weeks'], ['Updates', 'Weekly photos'], ['Teams', 'Our own'], ['Result', 'Built interior']],
    facts: [['Phase', 'Build and deliver'], ['When', 'Weeks 6 to 14'], ['Where', 'On site'], ['You provide', 'Access and decisions']],
  },
  {
    slug: 'site-supervision', key: 'motion', phase: 'Build and deliver', when: 'Weeks 6 to 14', title: 'Site supervision', bg: '#3a312d', ink: '#efded9',
    short: 'Weekly site reviews keep quality, cost and schedule on track.',
    overview: 'A dedicated site manager runs the project day to day. They coordinate every trade, check quality against the drawings and report to you every week on progress, cost and anything that needs your decision.',
    services: ['Project management', 'Quality control', 'Cost tracking'],
    scope: ['Daily site supervision', 'Trade coordination and scheduling', 'Quality checks against drawings', 'Weekly written progress reports', 'Cost tracking against the budget', 'Snag list management'],
    deliverables: ['Weekly progress reports', 'Photo and video updates', 'Updated cost tracker', 'A final snag list'],
    stages: [
      ['Coordinate', 'The site manager schedules each trade so work flows without clashes or idle days.'],
      ['Check', 'Every stage is checked against the drawings before the next trade starts.'],
      ['Report', 'You receive a short weekly report with photos, progress, spend to date and any decisions needed.'],
      ['Resolve', 'Issues are fixed as they appear, so the snag list at the end stays short.'],
    ],
    outcome: 'You stay informed without having to chase anyone, and the project stays on budget and on schedule.',
    stats: [['Visits', 'Daily'], ['Reports', 'Every week'], ['Budget', 'Tracked live'], ['Result', 'On time and on budget']],
    facts: [['Phase', 'Build and deliver'], ['When', 'Weeks 6 to 14'], ['Where', 'On site'], ['You provide', 'Quick approvals']],
  },
  {
    slug: 'styling-and-handover', key: 'motion', phase: 'Build and deliver', when: 'Final weeks', title: 'Styling and handover', bg: '#e6ddd3', ink: '#2b2523',
    short: 'Furniture, lighting and styling placed, then a walkthrough with you.',
    overview: 'Once the build is complete and cleaned, we bring in furniture, lighting, rugs, art and accessories and style every room. We then walk through the finished home with you, fix any snags and hand over the keys and care guides.',
    services: ['Furniture installation', 'Styling', 'Handover'],
    scope: ['Deep clean of the finished home', 'Furniture and lighting installation', 'Soft furnishings, art and accessories', 'Styling of every room', 'Walkthrough and snag fixing', 'Handover of keys and care guides'],
    deliverables: ['A fully styled home', 'A snag free handover', 'Care and warranty guides', 'Photographs of the finished space'],
    stages: [
      ['Clean', 'A specialist team cleans every surface, so the home is ready for furniture and for life.'],
      ['Install', 'Furniture, lighting and curtains are placed exactly as planned in the 3D design.'],
      ['Style', 'Rugs, art, plants and accessories are layered in until each room feels complete and lived in.'],
      ['Handover', 'We walk through with you, fix any final snags and hand over every guide and warranty.'],
    ],
    outcome: 'You step into a finished, styled home that looks like the renders and is ready to enjoy on day one.',
    stats: [['Duration', '1 to 2 weeks'], ['Snags', 'Fixed before keys'], ['Guides', 'Care and warranty'], ['Result', 'Move in ready']],
    facts: [['Phase', 'Build and deliver'], ['When', 'Final weeks'], ['Where', 'On site'], ['You provide', 'Your time for the walkthrough']],
  },
  {
    slug: 'aftercare', key: 'motion', phase: 'Build and deliver', when: 'After handover', title: 'Aftercare', bg: '#efded9', ink: '#2b2523',
    short: 'A follow up visit and one point of contact for anything that needs care.',
    overview: 'The relationship does not end at handover. We return after a few weeks to check that everything is working, fix anything that settles or needs adjusting, and stay your single point of contact for the life of the interior.',
    services: ['Follow up visit', 'Warranty support', 'Ongoing care'],
    scope: ['A follow up visit after four weeks', 'Adjusting doors, drawers and fittings', 'Touch up of paint and finishes', 'Warranty claims handled for you', 'Care advice for materials', 'Help with future changes'],
    deliverables: ['A follow up visit', 'Repairs and adjustments', 'Warranty support', 'A named point of contact'],
    stages: [
      ['Settle', 'New homes move a little as materials settle, so we wait a few weeks before the first check.'],
      ['Check', 'We visit, test every fitting and listen to how the home is working for you.'],
      ['Fix', 'Anything that needs adjusting, from a door to a paint touch up, is put right at no extra cost.'],
      ['Support', 'You keep one contact for warranties, care advice and any future changes to the home.'],
    ],
    outcome: 'Your interior keeps looking and working as it did on handover day, with someone to call if it ever does not.',
    stats: [['Follow up', 'After 4 weeks'], ['Fixes', 'No extra cost'], ['Warranty', 'Handled for you'], ['Result', 'Peace of mind']],
    facts: [['Phase', 'Build and deliver'], ['When', 'After handover'], ['Where', 'On site and by phone'], ['You provide', 'Any feedback']],
  },
];

const hash = (s) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

export const STEPS = RAW.map((r, idx) => ({
  ...r,
  artBg: r.bg, // colour of the card image only; every page uses the same pink so the header stays readable
  bg: '#efded9',
  idx,
  link: `/process/${r.slug}/`,
  light: false,
  description: r.short,
  model: MODELS[idx % MODELS.length],
  words: [r.phase, 'Step ' + String(idx + 1).padStart(2, '0')],
  client: 'Step ' + String(idx + 1).padStart(2, '0'),
  stages: r.stages.map(([title, text], k) => ({ n: String(k + 1).padStart(2, '0'), title, text })),
  h: hash(r.slug),
}));

export const bySlug = (slug) => STEPS.find((s) => s.slug === slug);
export const nextOf = (s) => STEPS[(STEPS.indexOf(s) + 1) % STEPS.length];

/** the `projects = [...]` script the engine reads, same shape as the Projects page */
export function processItems(offset = 0) {
  return STEPS.map((s, i) => ({
    project: {
      '0internal_or_external': '1',
      ID: String(2000 + i),
      group: 'process',
      title: s.title,
      link: s.link,
      description: s.short,
      bg_color: s.bg,
      light_mode: false,
      project_grid_category: [s.key],
      project_grid_file: false,
    },
    '0internal': { or: { external: 1 } },
    external: { project: { categories: '', description: '', name: '', url: '' } },
    images: [{ name: `process-${i + 1}-card`, image: `/dummy/process-${i + 1}.jpg`, image_size: [1024, 538], type: 'image', position: { x: 0, y: 0, z: 0 } }],
    videos: false,
    models: false,
  }));
}

/** the `projects = [...]` script for a page that only knows the steps */
export function processData() {
  return '\nprojects = ' + JSON.stringify(processItems()) + '\n';
}
