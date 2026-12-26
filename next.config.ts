import type { NextConfig } from 'next';

const buildVersion =
  process.env.VERCEL_DEPLOYMENT_ID ||
  process.env.VERCEL_GIT_COMMIT_SHA ||
  `local-${Date.now()}`;

const nextConfig: NextConfig = {
  env: {
    NEXT_PUBLIC_APP_BUILD_ID: buildVersion,
  },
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
