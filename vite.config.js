import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';

const { version } = JSON.parse(readFileSync(new URL('package.json', import.meta.url), 'utf8'));

export default defineConfig({
  // Relative Pfade: läuft unter tgd1975.github.io/<Repo>/ und /<Repo>/vorschau/ ebenso wie lokal.
  base: './',
  build: { chunkSizeWarningLimit: 2000 },
  define: { __VERSION__: JSON.stringify(version) },
});
