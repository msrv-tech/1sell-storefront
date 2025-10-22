/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true, // Включаем обратно
  experimental: {},
  poweredByHeader: false,
  images: {
    remotePatterns: [
      { protocol: 'http', hostname: '**' },
      { protocol: 'https', hostname: '**' },
    ],
    // Поддержка MEDIA_BASE_URL для изображений
    domains: process.env.MEDIA_BASE_URL ? [new URL(process.env.MEDIA_BASE_URL).hostname] : [],
  },
  // Вернули стандартный dev-пайплайн Next (Fast Refresh/HMR включены)
  async headers() {
    return [
      {
        source: "/api/catalog/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=30, s-maxage=60, stale-while-revalidate=120" },
        ],
      },
    ];
  },
};

module.exports = nextConfig;


