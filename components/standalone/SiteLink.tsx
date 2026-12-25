import Link from 'next/link';
import type { AnchorHTMLAttributes } from 'react';

/**
 * A link that moves between the plain React pages without a page load, through the Next router. About, Our Clients and
 * Design Your Space are now pages of the 3D site (components/engine/EngineReactPage.tsx), so like the rest of the 3D
 * site and the Residence they load in full: the 3D site runs its own engine outside React.
 */
export const SPA_PAGES: string[] = [];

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
