import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'RiderSity 騎域門市幸運轉盤',
    short_name: 'RiderSity 轉盤',
    description: 'RiderSity 騎域人身部品／安全帽專賣 門市櫃檯幸運轉盤',
    start_url: '/',
    display: 'standalone',
    background_color: '#090908',
    theme_color: '#090908',
    orientation: 'any',
    icons: [
      {
        src: '/icon-192.png?v=2',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icon-512.png?v=2',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icon-512-maskable.png?v=2',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
