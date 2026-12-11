import bundleAnalyzer from '@next/bundle-analyzer';

const withBundleAnalyzer = bundleAnalyzer({
  enabled: process.env.ANALYZE === 'true',
});

// Content switched off in src/lib/release/releases.ts shows on staging,
// previews and `next dev`, and never on the public site. Vercel says which
// environment a build is for; a local `next build` acts like the public site
// unless SHOW_UNRELEASED=true.
const vercelEnv = process.env.VERCEL_ENV;
const showUnreleasedContent = vercelEnv
  ? vercelEnv !== 'production'
  : process.env.NODE_ENV !== 'production' ||
    process.env.SHOW_UNRELEASED === 'true';

/** @type {import('next').NextConfig} */
const nextConfig = {
  env: {
    SHOW_UNRELEASED_CONTENT: String(showUnreleasedContent),
  },
  // Redirects moved to middleware for locale-aware routing (Phase 2)
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '*.trythedaisy.com',
      },
      {
        protocol: 'http',
        hostname: 'localhost',
      },
    ],
  },
  reactStrictMode: true,
  async rewrites() {
    return {
      // The llms files are kept in public/ but served through
      // src/app/llms/[file]/route.ts, which leaves out lines that link to
      // unreleased content. beforeFiles runs ahead of public/.
      beforeFiles: [
        { source: '/llms.txt', destination: '/llms/llms.txt' },
        { source: '/llms-full.txt', destination: '/llms/llms-full.txt' },
      ],
    };
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
        ],
      },
    ];
  },
};

export default withBundleAnalyzer(nextConfig);
