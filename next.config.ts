import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'cdn-general.cybassets.com',
      },
    ],
  },
};

export default nextConfig;
