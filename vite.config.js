import { defineConfig } from 'vite';

export default defineConfig({
  // Relative Pfade: läuft unter tgd1975.github.io/<Repo>/ ebenso wie lokal.
  base: './',
  build: { chunkSizeWarningLimit: 2000 },
});
