// Brand + copy overrides applied to the parsed legacy pages: Unseen Studio -> M Prime Interiors.
import { parseFragment } from 'parse5';

export const BRAND = 'M Prime Interiors';
export const CTA = { href: '/contact/', title: 'Book a consultation', text: 'Book a consultation' };

const HOME_DESC =
  "We're M Prime Interiors, an interior design studio crafting calm, considered homes and workspaces. From first sketch to final styling, we pair thoughtful planning with refined materials and detail you can feel.";

// Longest / most specific first.
const TEXT = [
  ["We're Unseen Studio, a world-class creative production agency. We help brands transform by blending meaningful branding, compelling digital experiences and motion productions. Design Studio of the Year – Awwwards.", HOME_DESC],
  ['We&#039;re Unseen Studio, a world-class creative production agency. We help brands transform by blending meaningful branding, compelling digital experiences and motion productions. Design Studio of the Year – Awwwards.', HOME_DESC],
  [' – Brand, Digital & Motion', ' | Interior Design Studio'],
  [' – Brand, Digital &amp; Motion', ' | Interior Design Studio'],
  [' – A Creative Production Studio', ' | Interior Design Studio'],
  ['A brand, digital and motion studio creating the unexpected', 'An interior design studio creating thoughtful spaces'],
  ['A brand, digital and motion studio creating', 'An interior design studio creating'],
  ['refreshingly unexpected ideas and striking visuals', 'calm, considered spaces and refined details'],
  ['that help bold brands cut through the noise.', 'that make every home feel quietly your own.'],
  ['Unseen Studio Home', `${BRAND} Home`],
  ['Unseen Studio®', BRAND],
  ['Unseen Studio', BRAND],
  ['View our work', 'View our projects'],
  ['projects@unseen.co', 'projects@mprimeinteriors.example'],
  ['hello@unseen.co', 'hello@mprimeinteriors.example'],
  ['(+44) 0117 922 6892', '(+00) 000 000 0000'],
  ['35a Colston Avenue', 'Studio address line'],
  ['Bristol, BS1 4TT', 'City, Postcode'],
  ['90 Paul Street', 'Showroom address line'],
  ['London, EC2A 4NE', 'City, Postcode'],
];
const EXACT = new Map([
  ['Bristol', 'Studio'],
  ['London', 'Showroom'],
  ['Unseen', 'M Prime'],
  ['Twitter', 'Facebook'],
  ['Dribbble', 'Pinterest'],
  ['Behance', 'Houzz'],
]);

export const FILTER_LABELS = { all: 'All', branding: 'Residential', digital: 'Commercial', motion: 'Hospitality', experiment: 'Styling' };
const DESCRIPTION = { branding: 'Residential Interior', digital: 'Commercial Interior', motion: 'Hospitality Interior', experiment: 'Interior Styling' };

const cls = (n) => (n.attrs?.find((a) => a.name === 'class')?.value || '').split(/\s+/);
const attr = (n, name) => n.attrs?.find((a) => a.name === name)?.value;
const setAttr = (n, name, value) => {
  const a = n.attrs.find((x) => x.name === name);
  if (a) a.value = value; else n.attrs.push({ name, value });
};
const delAttr = (n, name) => { n.attrs = n.attrs.filter((a) => a.name !== name); };

function brandString(s) {
  for (const [from, to] of TEXT) s = s.split(from).join(to);
  return s;
}

function walk(n, fn, parent = null) {
  fn(n, parent);
  (n.childNodes || []).forEach((c) => walk(c, fn, n));
  if (n.content) walk(n.content, fn, n);
}

export function applyContent(doc) {
  const head = doc.childNodes.find((n) => n.tagName === 'html').childNodes.find((n) => n.tagName === 'head');
  const dashes = (s) => s.split('&ndash;').join('|').split('–').join('|');

  walk(doc, (n, parent) => {
    if (n.nodeName === '#text') {
      const p = parent?.tagName;
      if (p === 'style') return;
      if (p === 'script') {
        if (attr(parent, 'type') === 'application/ld+json') n.value = dashes(brandString(n.value));
        return;
      }
      const trimmed = n.value.trim();
      if (EXACT.has(trimmed)) n.value = n.value.replace(trimmed, EXACT.get(trimmed));
      else n.value = brandString(n.value);
    }
    for (const a of n.attrs || []) {
      if (['href', 'src', 'xlink:href', 'class', 'id', 'data-src'].includes(a.name) && !/^mailto:|^tel:/.test(a.value)) continue;
      a.value = brandString(a.value);
    }
  });

  // metadata: no en dashes
  for (const n of head.childNodes) {
    if (n.tagName === 'title') n.childNodes.forEach((c) => { c.value = dashes(c.value); });
    if (n.tagName === 'meta') for (const a of n.attrs) if (a.name === 'content') a.value = dashes(a.value);
  }

  walk(doc, (n) => {
    // loader cubes: U N S E N E -> M P R I M E
    const letters = ['M', 'P', 'R', 'I', 'M', 'E'];
    if (n.tagName === 'div' && cls(n).includes('loader__box')) {
      n.childNodes.filter((c) => c.tagName === 'div').forEach((d, i) => { d.childNodes[0].value = letters[i]; });
    }
    // header wordmark
    if (n.tagName === 'div' && cls(n).includes('header__logo')) {
      const a = n.childNodes.find((c) => c.tagName === 'a');
      const svg = parseFragment(
        '<svg viewBox="0 0 1263.3 159.6" role="img" aria-label="M Prime Interiors"><text x="0" y="122" font-family="Saol Display, serif" font-size="148" textLength="1255" lengthAdjust="spacing">M Prime Interiors</text></svg>',
      ).childNodes[0];
      setAttr(a, 'href', '/');
      svg.parentNode = a;
      a.childNodes = [svg];
    }
    // filter labels (internal keys stay: the engine reads them)
    if (n.tagName === 'button' && attr(n, 'data-filter')) {
      const key = attr(n, 'data-filter');
      const t = n.childNodes.find((c) => c.nodeName === '#text' && c.value.trim());
      if (t) t.value = FILTER_LABELS[key] + '\n';
    }
    // footer CTA
    if (n.tagName === 'a' && cls(n).includes('js-rebrand-btn')) {
      setAttr(n, 'href', CTA.href);
      setAttr(n, 'title', CTA.title);
      delAttr(n, 'target');
      walk(n, (c) => { if (c.tagName === 'span' && cls(c).includes('btn__text')) c.childNodes[0].value = `\n${CTA.text}\n`; });
    }
    // placeholder contact + social links
    if (n.tagName === 'a') {
      const href = attr(n, 'href') || '';
      // the mirror stripped the site origin, leaving href="" on the Index links (it resolves to the current page)
      if (href === '' && cls(n).includes('js-nav-home')) setAttr(n, 'href', '/');
      if (href.startsWith('mailto:')) setAttr(n, 'href', brandString(href.replace('@unseen.co', '@mprimeinteriors.example')));
      if (href.startsWith('tel:')) setAttr(n, 'href', 'tel:(+00) 000 000 0000');
      if (cls(n).includes('js-social-links')) { setAttr(n, 'href', '#'); delAttr(n, 'target'); }
    }
  });

  // "Process" page: a standalone page (no engine), so the link is excluded from the engine's page switching
  const deepClone = (n, parent) => {
    const c = { ...n, parentNode: parent };
    if (n.attrs) c.attrs = n.attrs.map((a) => ({ ...a }));
    if (n.childNodes) c.childNodes = n.childNodes.map((k) => deepClone(k, c));
    return c;
  };
  // standalone pages, in the order they should appear after "Projects" (menuOnly: side menu, not the top bar)
  const EXTRA_PAGES = [
    { label: 'Process', href: '/process/' },
    // hidden for now: { label: 'Studio', href: '/studio/', menuOnly: true },
    // hidden for now: { label: 'Signature Homes', href: '/signature/', menuOnly: true },
    { label: 'Symphony of Spaces', href: '/symphony-of-spaces/' },
  ];
  const addProcessLink = (matchClass) => {
    walk(doc, (n) => {
      if (n.tagName !== 'a' || !cls(n).includes(matchClass) || attr(n, 'aria-label') !== 'Projects' || n.__done) return;
      const parent = n.parentNode;
      n.__done = true;
      // each copy goes straight after "Projects", so insert in reverse to keep the order above
      for (const page of [...EXTRA_PAGES].reverse()) {
        if (page.menuOnly && matchClass === 'nav-item') continue;
        const copy = deepClone(n, parent);
        setAttr(copy, 'href', page.href);
        setAttr(copy, 'aria-label', page.label);
        setAttr(copy, 'title', page.label);
        if (page.href !== '/process/') setAttr(copy, 'data-router-disabled', '');
        walk(copy, (c) => { if (c.nodeName === '#text' && c.value.trim() === 'Projects') c.value = c.value.replace('Projects', page.label); });
        parent.childNodes.splice(parent.childNodes.indexOf(n) + 1, 0, copy);
      }
    });
  };
  addProcessLink('nav-item');
  addProcessLink('menu__nav-item');
  let menuNo = 0;
  walk(doc, (n) => {
    if (n.tagName === 'span' && cls(n).includes('menu__nav-number')) n.childNodes[0].value = String(++menuNo).padStart(2, '0');
  });

  // naked loader cubes (one letter per element, in document order)
  const naked = [];
  walk(doc, (n) => { if (n.tagName === 'div' && cls(n).includes('js-naked-loader-box')) naked.push(n); });
  naked.forEach((d, i) => { d.childNodes[0].value = ['M', 'P', 'R', 'I', 'M', 'E'][i]; });
}

/** Interior categories + non-clickable cards. Internal filter keys are kept; only labels/descriptions change. */
export function transformProjects(code) {
  const start = code.indexOf('[', code.indexOf('projects'));
  const end = code.lastIndexOf(']');
  const items = JSON.parse(code.slice(start, end + 1));
  const rotate = ['branding', 'digital', 'motion'];
  let r = 0;
  for (const item of items) {
    const p = item.project;
    let cats = Array.isArray(p.project_grid_category) ? p.project_grid_category : [];
    if (!cats.length) cats = [rotate[r++ % rotate.length]];
    p.project_grid_category = cats;
    p.description = DESCRIPTION[cats[0]];
    p.link = '';
    if (item.external?.project) { item.external.project.url = ''; item.external.project.categories = ''; }
  }
  return code.slice(0, start) + JSON.stringify(items) + code.slice(end + 1);
}
