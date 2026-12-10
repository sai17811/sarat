import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  devIndicators: false,
  distDir: process.env.SARATHI_JOURNEY_BUILD === '1' ? '.next-journey' : process.env.SARATHI_PREMIERE_BUILD === '1' ? '.next-premiere' : process.env.SARATHI_CHAPTER_BUILD === '1' ? '.next-chapters' : process.env.SARATHI_BACKDROP_BUILD === '1' ? '.next-backdrop' : process.env.SARATHI_FULL_BUILD === '1' ? '.next-full' : process.env.SARATHI_SCROLL_BUILD === '1' ? '.next-scroll' : '.next',
  experimental: {
    // Tree-shake the big 3D helper barrels so only what we import ships.
    optimizePackageImports: ['@react-three/drei', '@react-three/postprocessing', 'maath'],
  },
  async headers() {
    return [
      {
        // Compressed 3D assets are immutable: cache them for a year.
        source: '/models/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
    ];
  },
};

export default nextConfig;
