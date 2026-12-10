/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

export default defineConfig({
  plugins: [svelte()],
  test: {
    include: ['tests/**/*.test.ts'],
    // Heure de Paris pour tous les tests, quel que soit le réglage de l'ordinateur
    // (indispensable pour tester les changements d'heure).
    env: { TZ: 'Europe/Paris' },
  },
});
