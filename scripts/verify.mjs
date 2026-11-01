// Compares the DOM of every built page against its legacy original (ignoring Next wrapper/scripts and whitespace-only text).
import fs from 'node:fs';
import { parse } from 'parse5';
const pages = [['index.html', 'index.html'], ['contact/index.html', 'contact.html'], ['world/index.html', 'world.html'], ['projects/index.html', 'projects.html'],
  ...fs.readdirSync('legacy/projects', { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => [`projects/${d.name}/index.html`, `projects/${d.name}.html`])];
const norm = (name, v) => (name === 'style' ? v.split(';').map((p) => p.trim().replace(/\s*:\s*/, ':')).filter(Boolean).join(';') : v);
const attrs = (n) => (n.attrs || []).map((a) => `${a.prefix ? a.prefix + ':' : ''}${a.name}=${norm(a.name, a.value)}`).sort().join(' ');
function flat(n, out, skip) {
  if (n.nodeName === '#comment') return;
  if (n.nodeName === '#text') { const t = n.value.replace(/\s+/g, ' ').trim(); if (t) out.push('T:' + t); return; }
  if (!n.tagName) { (n.childNodes || []).forEach((c) => flat(c, out, skip)); return; }
  if (skip(n)) return;
  const wrapper = n.tagName === 'div' && (n.attrs || []).some((a) => a.name === 'id' && a.value === '__next');
  if (!wrapper) out.push(`<${n.tagName} ${attrs(n)}>`);
  if (n.tagName === 'script' || n.tagName === 'style') { out.push('C:' + (n.childNodes || []).map((c) => c.value).join('').replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16))).replace(/\s+/g, ' ').trim()); return; }
  (n.tagName === 'template' ? n.content.childNodes : n.childNodes || []).forEach((c) => flat(c, out, skip));
}
const body = (f) => { const d = parse(fs.readFileSync(f, 'utf8')); return d.childNodes.find((n) => n.tagName === 'html').childNodes.find((n) => n.tagName === 'body'); };
const skip = (n) => {
  const id = (n.attrs || []).find((a) => a.name === 'id')?.value;
  const src = (n.attrs || []).find((a) => a.name === 'src')?.value || '';
  return id === '__NEXT_DATA__' || id === 'manifest-js' || id === 'vendor-js' || id === 'theme-js' || id === 'theme-js-extra' || (n.tagName === 'script' && src.startsWith('/_next/')) || (n.tagName === 'next-route-announcer') || (n.tagName === 'link' && (n.attrs || []).some((a) => a.name === 'as' && a.value === 'image'));
};
let bad = 0;
for (const [legacy, built] of pages) {
  const a = [], b = [];
  flat(body('legacy/' + legacy), a, skip); flat(body('.next/server/pages/' + built), b, skip);
  // legacy has the loader scripts inside <main> (dropped by skip) and an optional wp trailing script
  let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++;
  if (a.length === b.length && i === a.length) console.log('OK  ', legacy, a.length, 'nodes');
  else { bad++; console.log('DIFF', legacy, a.length, b.length, 'first diff @', i, '\n   legacy:', (a[i] || '').slice(0, 200), '\n   built :', (b[i] || '').slice(0, 200)); }
}
process.exit(bad ? 1 : 0);
