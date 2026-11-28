/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: { ignoreDuringBuilds: true },
  images: { unoptimized: true },
  // the logo is drawn into signed PDFs on the server
  outputFileTracingIncludes: { '/**/signed/**': ['./public/media/logo-ink.png'] },
  async headers() {
    return [{ source: '/media/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] }];
  }
};
export default nextConfig;
