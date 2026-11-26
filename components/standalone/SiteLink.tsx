import Link from 'next/link';
import type { AnchorHTMLAttributes } from 'react';

/**
 * A link that moves between the plain React pages (Our Clients, Design your space) without a page load, through the
 * Next router. Links to the 3D site and the Residence still load the page in full, because those pages run their own
 * engine outside React.
 */
export const SPA_PAGES = ['/clients/', '/design-your-space/'];

export default function SiteLink({ href, children, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  if (SPA_PAGES.includes(href)) {
    return (
      <Link href={href} data-spa="" {...rest}>
        {children}
      </Link>
    );
  }
  return (
    <a href={href} {...rest}>
      {children}
    </a>
  );
}
