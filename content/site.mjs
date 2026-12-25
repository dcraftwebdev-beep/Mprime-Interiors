// The site's public address, for canonical links, og:url and the sitemap (search engines need full addresses).
// Set NEXT_PUBLIC_SITE_URL to the real domain when the site goes live (on Vercel: Project settings, Environment
// Variables), e.g. https://www.mprimeinteriors.com. Until then it uses a placeholder.
// On localhost the pages also point their canonical at the address being browsed (public/assets/scripts/curtain.js),
// so a Lighthouse run on your own machine checks the same thing it will on the live site.
export const SITE_URL = String(process.env.NEXT_PUBLIC_SITE_URL || 'https://www.mprimeinteriors.example').replace(/\/+$/, '');

/** a full address for a path on this site: abs('/projects/') -> https://…/projects/ */
export const abs = (path = '/') => SITE_URL + (String(path).startsWith('/') ? path : '/' + path);

// Book a consultation opens a WhatsApp chat with the studio, the first message already typed
export const WHATSAPP = '919655353454';
export const waLink = (text = 'Hello M Prime Interiors, I would like to book a consultation.') =>
  'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(text);
