import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'WEday — Collaborative Software Workspace',
    short_name: 'WEday',
    description:
      'Build. Collaborate. Ship Smarter. Connect requirements, architecture, source code, CI testing, and AI intelligence.',
    start_url: '/workspace',
    display: 'standalone',
    background_color: '#F5F6FA',
    theme_color: '#6C5CE7',
    orientation: 'any',
    icons: [
      {
        src: '/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
      {
        src: '/weday-app.ico',
        sizes: '48x48 256x256',
        type: 'image/x-icon',
      },
    ],
  };
}
