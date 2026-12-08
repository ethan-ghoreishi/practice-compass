/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { appVersion } from './scripts/app-version.mjs';

// Served from GitHub Pages at /practice-compass/ (deploy.yml). Override with
// PC_BASE=/ if it ever moves to its own host.
const prodBase = process.env.PC_BASE ?? '/practice-compass/';

// Restrictive CSP for the published app (Pages can't set headers, so it ships
// as a meta tag): no third-party scripts/styles/frames; network access only
// to same-origin assets and the GitHub API for sync. Build-only — the dev
// server needs its own inline preamble.
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "media-src 'self' blob:",
  "connect-src 'self' https://api.github.com",
  "worker-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-src 'none'",
].join('; ');

function cspPlugin() {
  return {
    name: 'inject-csp',
    apply: 'build' as const,
    transformIndexHtml() {
      return [
        {
          tag: 'meta',
          attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP },
          injectTo: 'head-prepend' as const,
        },
      ];
    },
  };
}

// https://vite.dev/config/
export default defineConfig(({ command, isPreview }) => ({
  // `vite preview` serves the PRODUCTION build — it must use the prod base.
  base: command === 'build' || isPreview ? prodBase : '/',
  // The build stamp Settings names: the last commit that changed what ships
  // (scripts/app-version.mjs), so an unchanged app rebuilds byte for byte.
  define: {
    __APP_VERSION__: JSON.stringify(appVersion()),
  },
  plugins: [
    react(),
    cspPlugin(),
    VitePWA({
      // The worker is src/sw.ts, built with this config's `define`, so it carries
      // the build stamp as its release (src/components/appUpdate.ts asks it).
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.ts',
      // The app registers its own worker, once per page (src/components/appUpdate.ts).
      injectRegister: false,
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Practice Compass',
        short_name: 'Compass',
        description:
          'A calm, local-first music practice tracker. One item, one focus — and a path you can trust.',
        theme_color: '#16181d',
        background_color: '#16181d',
        display: 'standalone',
        start_url: './',
        scope: './',
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      injectManifest: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
        // A classic worker script, as the shipped registration expects.
        rollupFormat: 'iife',
      },
    }),
  ],
  test: {
    environment: 'node',
    // `tests/` holds the two real-browser journeys. They are ordinary Vitest
    // tests driving Playwright as a LIBRARY, so their results land in the same
    // report the check engine reads — a standalone Playwright run would not.
    include: ['src/**/*.test.ts', 'tests/**/*.test.ts'],
    // A journey starts a dev server, launches a browser and walks several
    // screens; the unit tests are unaffected by a generous ceiling.
    testTimeout: 180_000,
    hookTimeout: 180_000,
  },
}));
