/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import pkg from './package.json' with { type: 'json' };

export default defineConfig({
  plugins: [svelte()],
  // Numéro de version affiché dans « À propos » (vient de package.json).
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  test: {
    include: ['tests/**/*.test.ts'],
    // Heure de Paris pour tous les tests, quel que soit le réglage de l'ordinateur
    // (indispensable pour tester les changements d'heure).
    env: { TZ: 'Europe/Paris' },
  },
});
