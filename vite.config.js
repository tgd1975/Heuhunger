import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { defineConfig } from 'vite';

const { version } = JSON.parse(readFileSync(new URL('package.json', import.meta.url), 'utf8'));

// Jeder Ordner mit einer index.html ist ein eigenes Spiel, die index.html ganz oben ist die Auswahl.
const spiele = readdirSync('.', { withFileTypes: true })
  .filter((d) => d.isDirectory() && !['dist', 'node_modules', 'public'].includes(d.name) && existsSync(`${d.name}/index.html`))
  .map((d) => `${d.name}/index.html`);

export default defineConfig({
  // Relative Pfade: läuft unter tgd1975.github.io/<Repo>/ und /<Repo>/vorschau/ ebenso wie lokal.
  base: './',
  build: { chunkSizeWarningLimit: 2000, rollupOptions: { input: ['index.html', ...spiele] } },
  define: { __VERSION__: JSON.stringify(version) },
});
