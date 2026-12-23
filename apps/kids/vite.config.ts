import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { loadEnv } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';

import { kidsHeaders } from './tooling/kids-headers.ts';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  return {
    plugins: [
      react(),
      tailwindcss(),
      kidsHeaders({ apiUrl: env.VITE_API_URL, studioOrigin: env.VITE_ADMIN_ORIGIN }),
      VitePWA({
        registerType: 'autoUpdate',
        manifest: {
          name: 'DreamyLearn',
          short_name: 'DreamyLearn',
          theme_color: '#faf7f2',
          background_color: '#faf7f2',
          display: 'standalone',
          icons: [
            { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
            { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
            { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,woff2}'],
          // The saved start page forbids embedding, so /preview must always come from the network.
          navigateFallbackDenylist: [/^\/art\//, /^\/packs\//, /^\/preview$/],
          runtimeCaching: [
            {
              urlPattern: ({ url }) => url.pathname.startsWith('/art/'),
              handler: 'CacheFirst',
              options: { cacheName: 'dl-art-v1', expiration: { maxEntries: 120 } },
            },
            {
              // The app saves packs in this cache itself; pictures shown by an <img> must find them there.
              urlPattern: ({ url, request }) =>
                url.pathname.startsWith('/packs/') && request.destination === 'image',
              handler: 'CacheFirst',
              options: { cacheName: 'dl-packs-v1' },
            },
          ],
        },
      }),
    ],
    build: {
      rollupOptions: {
        output: { entryFileNames: 'assets/entry-[hash].js' },
      },
    },
    test: {
      environment: 'jsdom',
      globals: true,
      setupFiles: ['./vitest.setup.ts'],
      include: ['src/**/*.test.{ts,tsx}', 'tooling/**/*.test.ts'],
    },
  };
});
