import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  // GitHub Pages serves the app from /<repo-name>/; everywhere else it lives at the root.
  base: process.env.BASE_PATH ?? '/',
  // Shown on the Account page so you can check which version a phone is running.
  define: { __APP_BUILD__: JSON.stringify(new Date().toISOString()) },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',

      // Adds the phone-notification handlers (public/push-sw.js) to the service worker.
      workbox: {
        importScripts: ['push-sw.js'],
        // The plain web pages (privacy policy, delete account…) open as themselves, not as the app.
        navigateFallbackDenylist: [/^\/(privacy|terms|medical|delete-account|unsubscribe|go)(\/|$)/],
        // Keep fonts and images too, so the app looks right offline.
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
      },

      includeAssets: [
        'app-icon.svg',
        'app-icon-hb.svg',
        'favicon.ico',
        'favicon-hb-16.png',
        'favicon-hb-32.png',
        'pwa-64x64.png',
        'apple-touch-icon-180x180.png',
        'apple-touch-icon-hb-180.png',
      ],

      manifest: {
        name: 'Hatch & Bloom',
        short_name: 'Hatch&Bloom',
        description:
          'Hatch & Bloom: your treatment, medication and appointments in one calm place.',
        theme_color: '#f3efe5',
        background_color: '#f3efe5',
        display: 'standalone',
        orientation: 'portrait-primary',
        start_url: './',
        scope: './',

        icons: [
          {
            src: 'pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'maskable-icon-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
    }),
  ],
});