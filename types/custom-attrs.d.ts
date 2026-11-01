import 'react';

// Attributes the original theme scripts read from the markup (dom2webgl, asscroll).
declare module 'react' {
  interface HTMLAttributes<T> {
    asscroll?: string;
    dom2webgl?: string;
  }
  interface VideoHTMLAttributes<T> {
    alt?: string;
  }
  interface SVGAttributes<T> {
    transformOrigin?: string;
  }
}
