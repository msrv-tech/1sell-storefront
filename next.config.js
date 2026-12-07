/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true, // Включаем обратно
  poweredByHeader: false,
  typescript: { tsconfigPath: './tsconfig.app.json' },
  images: {
    remotePatterns: [
      { protocol: 'http', hostname: '**' },
      { protocol: 'https', hostname: '**' },
    ],
  },
};

module.exports = nextConfig;


