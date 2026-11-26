// Writes public/sitemap.xml and public/robots.txt from the site's own page lists, with full addresses from
// content/site.mjs (set NEXT_PUBLIC_SITE_URL to the real domain). Runs before every build (package.json "build").
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { abs } from '../content/site.mjs';
import { PROJECTS } from '../content/projects.mjs';
import { STEPS } from '../content/process.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const today = new Date().toISOString().slice(0, 10);

// the pages people and search engines should find (Studio and Signature Homes are hidden for now: they redirect home)
const pages = [
  ['/', '1.0', 'weekly'],
  ['/projects/', '0.9', 'weekly'],
  ...PROJECTS.map((p) => [p.link, '0.8', 'monthly']),
  ['/process/', '0.7', 'monthly'],
  ...STEPS.map((s) => [s.link, '0.6', 'monthly']),
  ['/clients/', '0.7', 'monthly'],
  ['/design-your-space/', '0.7', 'monthly'],
  ['/contact/', '0.8', 'yearly'],
  ['/world/', '0.5', 'monthly'],
  ['/symphony-of-spaces/', '0.5', 'monthly'],
];
const seen = new Set();
const xml = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...pages.filter(([u]) => !seen.has(u) && seen.add(u)).map(([u, pr, ch]) =>
    `  <url><loc>${abs(u)}</loc><lastmod>${today}</lastmod><changefreq>${ch}</changefreq><priority>${pr}</priority></url>`),
  '</urlset>',
  '',
].join('\n');
fs.writeFileSync(path.join(root, 'public', 'sitemap.xml'), xml);

const robots = [
  '# M Prime Interiors',
  'User-agent: *',
  'Allow: /',
  'Disallow: /api/',
  '',
  `Sitemap: ${abs('/sitemap.xml')}`,
  '',
].join('\n');
fs.writeFileSync(path.join(root, 'public', 'robots.txt'), robots);
console.log(`sitemap.xml: ${seen.size} pages; robots.txt written (${abs('/')})`);
