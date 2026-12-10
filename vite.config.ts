/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { VitePWA } from 'vite-plugin-pwa';

/** Fond sombre du thème (bg.main, docs/design-tokens.md) : écran de lancement et barre du téléphone. */
const BG_MAIN = '#16181D';

/**
 * Adresse de l'appli en ligne : GitHub Pages la sert sous /TinyPal/ (nom du dépôt).
 * En développement et en test, elle reste à la racine (/).
 * Pour un autre hébergeur servi à la racine, remplacer par '/'.
 */
const PUBLISHED_BASE = '/TinyPal/';

export default defineConfig(({ command, isPreview }) => ({
  // Construction et prévisualisation (bun run preview) : même adresse que l'appli en ligne.
  base: command === 'build' || isPreview ? PUBLISHED_BASE : '/',
  plugins: [
    svelte(),
    // Appli installable et utilisable hors-ligne (PWA).
    VitePWA({
      // Les mises à jour s'installent toutes seules, sans rien demander.
      registerType: 'autoUpdate',
      // L'enregistrement est fait par src/services/pwa.ts.
      injectRegister: false,
      manifest: {
        name: 'TinyPal',
        short_name: 'TinyPal',
        description: 'Une quête à la fois, sans culpabilité.',
        lang: 'fr',
        // Adresses relatives : elles suivent l'adresse de l'appli (/TinyPal/ ou /).
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'portrait',
        background_color: BG_MAIN,
        theme_color: BG_MAIN,
        icons: [
          { src: 'icons/logo-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icons/logo-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icons/logo-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Tout ce qu'il faut pour fonctionner sans réseau : code, styles, images, polices, sons.
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,ogg,mp3}'],
        // Hors-ligne, toute adresse ouvre l'appli.
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
      },
      // Pas de service worker pendant le développement (évite les surprises de cache).
      devOptions: { enabled: false },
    }),
  ],
  test: {
    include: ['tests/**/*.test.ts'],
    // Heure de Paris pour tous les tests, quel que soit le réglage de l'ordinateur
    // (indispensable pour tester les changements d'heure).
    env: { TZ: 'Europe/Paris' },
  },
}));
