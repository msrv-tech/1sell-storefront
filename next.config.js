/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  experimental: {},
  poweredByHeader: false,
  // Ensure file watching works reliably inside Docker (enable polling)
  webpackDevMiddleware: (config) => {
    config.watchOptions = {
      poll: 1000,
      aggregateTimeout: 300,
      ignored: ["**/node_modules/**"],
    };
    return config;
  },
  images: {
    remotePatterns: [
      { protocol: 'http', hostname: '**' },
      { protocol: 'https', hostname: '**' },
    ],
  },
  async headers() {
    return [
      {
        source: "/api/catalog/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=30, s-maxage=60, stale-while-revalidate=120" },
        ],
      },
      {
        source: "/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=60, must-revalidate" },
        ],
      },
    ];
  },
};

module.exports = nextConfig;


