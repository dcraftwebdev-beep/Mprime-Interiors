const prod = process.env.NODE_ENV === 'production';

/** @type {import('next').NextConfig} */
const nextConfig = {
  // The original engine owns the DOM after load; double-invoked effects would boot it twice.
  reactStrictMode: false,
  // Matches the original WordPress URLs (/projects/asaro/).
  trailingSlash: true,
  poweredByHeader: false,
  // lets a throwaway dev server use its own build folder so it never overwrites the production one
  distDir: process.env.NEXT_DIST || '.next',
  async headers() {
    // Files under /public are otherwise sent with max-age=0, so every page change revalidated every script,
    // font, model and image. Cache them (production only, so edits show up straight away in dev).
    if (!prod) return [];
    return [
      {
        // the experience's models, textures, audio and scripts never change under the same name
        source: '/symphony-of-spaces/wp-content/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
      {
        source: '/(assets|dummy)/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' }],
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
    ];
  },
  async rewrites() {
    return {
      // beforeFiles so these win over the plain copies in /public (compressed copies of the big text files)
      beforeFiles: [
        { source: '/symphony-of-spaces/wp-content/:p(.*\\.(?:js|json|wasm))', destination: '/api/zstatic?r=symphony&p=:p' },
        { source: '/assets/:p(.*\\.(?:js|css|json|svg|wasm))', destination: '/api/zstatic?r=assets&p=:p' },
      ],
      afterFiles: [{ source: '/symphony-of-spaces/', destination: '/symphony-of-spaces/index.html' }],
    };
  },
};

export default nextConfig;
