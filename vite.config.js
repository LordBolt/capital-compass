import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { FIREBASE_AUTH_HOST } from './src/utils/authDomain.js';

export default defineConfig({
  server: {
    proxy: {
      '/__/auth': {
        target: `https://${FIREBASE_AUTH_HOST}`,
        changeOrigin: true,
        secure: true,
      },
      '/__/firebase': {
        target: `https://${FIREBASE_AUTH_HOST}`,
        changeOrigin: true,
        secure: true,
      },
    },
  },
  test: {
    environment: 'node',
    environmentMatchGlobs: [['**/*.ui.test.{js,jsx}', 'jsdom']],
    setupFiles: ['./src/test/setup.js'],
    include: ['src/**/*.test.js', 'src/**/*.ui.test.jsx'],
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return;

          if (id.includes('@firebase/firestore') || id.includes('firebase/firestore')) {
            return 'firebase-firestore';
          }
          if (
            id.includes('@firebase/auth') ||
            id.includes('firebase/auth') ||
            id.includes('@firebase/app')
          ) {
            return 'firebase-core';
          }
          if (id.includes('firebase') || id.includes('@firebase')) {
            return 'firebase-misc';
          }
          if (id.includes('react-dom') || id.includes('/react/')) {
            return 'react';
          }
          return 'vendor';
        },
      },
    },
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['icons/**/*', 'favicon.ico', 'favicon.png'],
      manifest: {
        name: 'Capital Compass',
        short_name: 'Capital Compass',
        description: 'Monthly expenses, budgets, and credit card tracking.',
        theme_color: '#0f1218',
        background_color: '#0f1218',
        display: 'standalone',
        orientation: 'any',
        start_url: '/',
        icons: [
          {
            src: 'icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'icons/maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,svg,woff2}'],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/__\/auth/, /^\/__\/firebase/],
      },
    }),
  ],
});
