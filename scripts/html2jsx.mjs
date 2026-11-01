// Converts parse5 nodes into JSX source text. Output is faithful to the DOM
// (attributes, text, whitespace between inline siblings), not prettified.
const ATTR = {
  class: 'className', for: 'htmlFor', tabindex: 'tabIndex', colspan: 'colSpan', rowspan: 'rowSpan',
  autoplay: 'autoPlay', playsinline: 'playsInline', crossorigin: 'crossOrigin', srcset: 'srcSet',
  maxlength: 'maxLength', readonly: 'readOnly', contenteditable: 'contentEditable', fetchpriority: 'fetchPriority',
  controlslist: 'controlsList', allowfullscreen: 'allowFullScreen', referrerpolicy: 'referrerPolicy',
  autocomplete: 'autoComplete', enctype: 'encType', datetime: 'dateTime', usemap: 'useMap',
  'accept-charset': 'acceptCharset', 'http-equiv': 'httpEquiv', frameborder: 'frameBorder',
  'xlink:href': 'xlinkHref', 'xmlns:xlink': 'xmlnsXlink', 'xml:space': 'xmlSpace', itemscope: 'itemScope',
  itemprop: 'itemProp', itemtype: 'itemType', charset: 'charSet',
};
const BOOL = new Set(['muted', 'loop', 'controls', 'disabled', 'checked', 'selected', 'required', 'hidden', 'defer', 'async', 'itemScope', 'playsInline', 'autoPlay', 'allowFullScreen']);
const INLINE = new Set(['a', 'span', 'b', 'i', 'em', 'strong', 'small', 'img', 'svg', 'button', 'label', 'br', 'sup', 'sub', 'u', 'code', 'video', 'input', 'abbr', 'mark', 'time']);
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const BS = String.fromCharCode(92);

const camel = (s) => s.replace(/-([a-z])/g, (_, c) => c.toUpperCase());

function attrName(name, inSvg) {
  if (ATTR[name]) return ATTR[name];
  if (name.startsWith('data-') || name.startsWith('aria-')) return name;
  if (inSvg && name.includes('-')) return camel(name);
  return name;
}

function styleObj(css) {
  const parts = css.split(';').map((p) => p.trim()).filter(Boolean);
  const out = parts.map((p) => {
    const i = p.indexOf(':');
    const k = p.slice(0, i).trim();
    const v = p.slice(i + 1).trim();
    const key = k.startsWith('--') ? JSON.stringify(k) : /^-(webkit|moz|ms)-/i.test(k) ? JSON.stringify(camel(k)) : camel(k);
    return `${key}: ${JSON.stringify(v)}`;
  });
  return `{{ ${out.join(', ')} }}`;
}

const rawText = (node) => (node.childNodes || []).map((c) => c.value ?? '').join('');

function plainText(t) {
  if (!t || t !== t.trim()) return false;
  return !/[{}<>&"'`\n]/.test(t) && !t.includes(BS);
}

export function toJsx(node, ctx = {}, indent = 0) {
  const pad = '  '.repeat(indent);
  if (node.nodeName === '#text') return JSON.stringify(node.value);
  if (node.nodeName === '#comment') return '';
  const tag = node.tagName;
  const inSvg = ctx.svg || tag === 'svg';
  let attrs = '';
  for (const a of node.attrs || []) {
    const n = attrName(a.prefix ? `${a.prefix}:${a.name}` : a.name, inSvg);
    const v = a.value;
    if (n === 'style') { attrs += ` style=${styleObj(v)}`; continue; }
    if (BOOL.has(n) && (v === '' || v === n)) { attrs += ` ${n}`; continue; }
    if (/[{}"&\n]/.test(v) || v.includes(BS)) attrs += ` ${n}={${JSON.stringify(v)}}`;
    else attrs += ` ${n}="${v}"`;
  }
  const kids = tag === 'template' ? node.content.childNodes : node.childNodes || [];
  if (tag === 'script' || tag === 'style') {
    const code = rawText(node);
    if (!code.trim()) return `${pad}<${tag}${attrs} />`;
    return `${pad}<${tag}${attrs} dangerouslySetInnerHTML={{ __html: ${JSON.stringify(code)} }} />`;
  }
  if (VOID.has(tag)) return `${pad}<${tag}${attrs} />`;
  const inner = childrenJsx(kids, { svg: inSvg }, indent + 1);
  if (!inner.trim()) return `${pad}<${tag}${attrs} />`;
  return `${pad}<${tag}${attrs}>\n${inner}\n${pad}</${tag}>`;
}

const isInline = (n) => n.nodeName === '#text' || INLINE.has(n.tagName);

export function childrenJsx(kids, ctx, indent) {
  const pad = '  '.repeat(indent);
  const lines = [];
  const real = kids.filter((k) => k.nodeName !== '#comment');
  real.forEach((k, i) => {
    if (k.nodeName === '#text') {
      const t = k.value;
      if (!t.trim()) {
        const prev = real[i - 1], next = real[i + 1];
        if (prev && next && isInline(prev) && isInline(next)) lines.push(`${pad}{" "}`);
        return;
      }
      lines.push(plainText(t) ? `${pad}${t}` : `${pad}{${JSON.stringify(t)}}`);
      return;
    }
    lines.push(toJsx(k, ctx, indent));
  });
  return lines.join('\n');
}
