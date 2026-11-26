import type { AppProps } from 'next/app';
import { useEffect, useRef } from 'react';

export default function App({ Component, pageProps }: AppProps) {
  // the body class is written by _document on a full load; when the router moves between the plain React pages
  // (Our Clients, Design your space) it is swapped here. Never on the first render: the 3D site adds its own classes.
  const bodyClass = (pageProps as { bodyClass?: string }).bodyClass ?? '';
  const prev = useRef(bodyClass);
  useEffect(() => {
    if (prev.current === bodyClass) return;
    const b = document.body.classList;
    if (prev.current) b.remove(...prev.current.split(' '));
    if (bodyClass) b.add(...bodyClass.split(' '));
    prev.current = bodyClass;
  }, [bodyClass]);
  return <Component {...pageProps} />;
}
