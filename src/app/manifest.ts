import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'RiderSity 騎域門市幸運轉盤',
    short_name: 'RiderSity 轉盤',
    description: 'RiderSity 騎域人身部品／安全帽專賣 門市櫃檯幸運轉盤',
    start_url: '/',
    display: 'standalone',
    background_color: '#08090b',
    theme_color: '#000000',
    orientation: 'portrait',
  };
}
