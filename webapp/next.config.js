/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  serverExternalPackages: ['firebase-admin'],
  outputFileTracingIncludes: {
    "/**": ["./node_modules/jose/dist/**/*"],
  },
  async rewrites() {
    return [
      {
        source: '/dashboard',
        destination: '/',
      },
      {
        source: '/dashboard/:path*',
        destination: '/',
      },
    ];
  },
};

module.exports = nextConfig;