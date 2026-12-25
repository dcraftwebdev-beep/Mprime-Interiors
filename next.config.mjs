import path from 'node:path';
import { createRequire } from 'node:module';

const prod = process.env.NODE_ENV === 'production';
const nextDir = path.dirname(createRequire(import.meta.url).resolve('next/package.json'));
// On Vercel, files in /public are served by its CDN, compressed and cached at the edge. The /api/zstatic route
// (compressed copies for self hosting with `next start`) would put a serverless function in front of every script
// instead: never cached, a cold start per visit, 1 to 3 s per file on a tablet. So it is only used off Vercel.
const onVercel = !!process.env.VERCEL;

/** @type {import('next').NextConfig} */
const nextConfig = {
  // The original engine owns the DOM after load; double-invoked effects would boot it twice.
  reactStrictMode: false,
  // Every address ends in a slash (/projects/anand-villa/), as the site's links and sitemap expect.
  trailingSlash: true,
  // Next ships polyfills for old browsers (Array.prototype.at, flat, Object.hasOwn, ...) in every page's main script.
  // Every browser the site supports (it needs WebGL 2 and modern CSS) has them built in, so they are left out.
  webpack(config, { isServer, dev }) {
    if (!isServer && !dev) {
      config.resolve.alias = {
        ...config.resolve.alias,
        [path.join(nextDir, 'dist/build/polyfills/polyfill-module.js')]: false,
      };
    }
    return config;
  },
  poweredByHeader: false,
  // lets a throwaway dev server use its own build folder so it never overwrites the production one
  distDir: process.env.NEXT_DIST || '.next',
  async headers() {
    // Files under /public are otherwise sent with max-age=0, so every page change revalidated every script,
    // font, model and image. Cache them (production only, so edits show up straight away in dev).
    // In dev only the room's heavy files are kept for a day (they change name when they change: riviera.v10.pack,
    // riviera-tex*.webp?v=9), so a refresh of homev4 does not fetch 10 MB again
    if (!prod) return [
      { source: '/assets/models/home/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=86400' }] },
      { source: '/assets/images/home/:p(riviera-tex.*)', headers: [{ key: 'Cache-Control', value: 'public, max-age=86400' }] },
    ];
    return [
      {
        // the experience's models, textures, audio and scripts never change under the same name
        source: '/symphony-of-spaces/static/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
      {
        // the Residence (the home page): its film frames, panoramas, audio and scripts
        source: '/welcome/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' }],
      },
      {
        source: '/(assets|dummy)/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' }],
      },
      {
        // fonts never change under the same name
        source: '/assets/fonts/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
      {
        // photos and pictures: a month (a replaced photo gets a new name)
        source: '/assets/:p(.*\.(?:webp|jpg|jpeg|png|avif))',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=2592000, stale-while-revalidate=604800' }],
      },
      {
        // the site's own scripts and styles keep their names when edited: browsers check them on each visit
        // (a quick "not modified" from the CDN) so a new deploy shows straight away. Later rules win.
        source: '/assets/:p(.*\\.(?:js|css|json|svg|wasm))',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' }],
      },
    ];
  },
  // Studio and Signature Homes are hidden for now: their pages stay in the code but send visitors home.
  // Remove the /studio/ and /signature/ lines (and restore the menu links) to bring them back.
  async redirects() {
    return [
      { source: '/gravity/', destination: '/', permanent: false },
      { source: '/studio/', destination: '/', permanent: false },
      { source: '/signature/', destination: '/', permanent: false },
      // the Residence is the 360 view now (/360/): its old address sends visitors there
      { source: '/welcome/', destination: '/360/', permanent: false },
      { source: '/welcome', destination: '/360/', permanent: false },
    ];
  },
  async rewrites() {
    return {
      // beforeFiles so these win over the plain copies in /public (compressed copies of the big text files)
      beforeFiles: [
      ].concat(onVercel
        ? []
        : [
            { source: '/symphony-of-spaces/static/:p(.*\\.(?:js|json|wasm))', destination: '/api/zstatic?r=symphony&p=:p' },
            { source: '/assets/:p(.*\\.(?:js|css|json|svg|wasm))', destination: '/api/zstatic?r=assets&p=:p' },
          ]),
      afterFiles: [
        { source: '/symphony-of-spaces/', destination: '/symphony-of-spaces/index.html' },
        // The Residence: the 360 degree welcome page, a static page of its own (public/welcome/; the old earlier welcome scroll is in legacy/welcome-empire/)
        { source: '/welcome/', destination: '/welcome/index.html' },
        // the third home section: premotio's scroll story (shared with permission) with M Prime's words and photos, public/story/
        { source: '/story/', destination: '/story/index.html' },
        // a fifth home page, under trial: the Riviera film (film/, built into public/film/) with M Prime's words and fonts
        { source: '/homev5/', destination: '/film/index.html' },
        { source: '/film/', destination: '/film/index.html' },
        // a sixth home page, under trial: One Thread, a friend's portfolio shared with permission (mirrored into
        // public/v6/), with M Prime's words and interiors
        { source: '/homev6/', destination: '/v6/index.html' },
        { source: '/v6/', destination: '/v6/index.html' },
        // homev7, the Halden Peaks elevator ride (public/v7/): the home page shows it in a frame (pages/index.tsx), so
        // Home is a page of the 3D site. The earlier home page is kept at /homev1/ (pages/homev1.tsx).
        { source: '/homev7/', destination: '/v7/index.html' },
        { source: '/v7/', destination: '/v7/index.html' },
      ],
    };
  },
};

export default nextConfig;
