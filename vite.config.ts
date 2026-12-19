import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: './',
  plugins: [
    preact(),
    VitePWA({
      registerType: 'prompt',
      workbox: { globPatterns: ['**/*.{js,css,html,png,woff2}'] },
      manifest: {
        id: './', name: 'Passada', short_name: 'Passada', lang: 'pt-BR', start_url: './', scope: './',
        description: 'Treinos de esteira com ritmo, inclinação e agenda.',
        display: 'standalone', orientation: 'portrait', background_color: '#d6e7e8', theme_color: '#d6e7e8',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  test: { include: ['tests/**/*.test.ts'] },
});
