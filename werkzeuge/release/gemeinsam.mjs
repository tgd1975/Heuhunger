/** Gemeinsames für die Release-Skripte: Versionen, Tags, package.json und CHANGELOG. */
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const WURZEL = fileURLToPath(new URL('../../', import.meta.url));
export const OFFEN = 'Unveröffentlicht';

export const git = (...args) => execFileSync('git', args, { cwd: WURZEL, encoding: 'utf8' }).trim();
export const lies = (datei) => readFileSync(`${WURZEL}${datei}`, 'utf8');
export const schreibe = (datei, inhalt) => writeFileSync(`${WURZEL}${datei}`, inhalt);

// --- Versionen -----------------------------------------------------------------

/** "1.2.3" -> [1, 2, 3], sonst undefined. Keine führenden Nullen, keine Zusätze. */
export function zerlege(version) {
  const treffer = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.exec(version ?? '');
  return treffer ? treffer.slice(1).map(Number) : undefined;
}

export function vergleiche(a, b) {
  const [x, y] = [zerlege(a), zerlege(b)];
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i];
  return 0;
}

export function erhoehe(version, stufe) {
  const [major, minor, fix] = zerlege(version);
  if (stufe === 'major') return `${major + 1}.0.0`;
  if (stufe === 'minor') return `${major}.${minor + 1}.0`;
  return `${major}.${minor}.${fix + 1}`;
}

/** Alle veröffentlichten Versionen laut Tags, die höchste zuletzt. */
export function veroeffentlichte() {
  return git('tag', '--list', 'v*')
    .split('\n')
    .map((tag) => tag.slice(1))
    .filter(zerlege)
    .sort(vergleiche);
}

export const letzteVersion = () => veroeffentlichte().at(-1);
export const paketVersion = () => JSON.parse(lies('package.json')).version;

// --- CHANGELOG -----------------------------------------------------------------

/** Zerlegt in Kopf und Abschnitte. `name` ist das erste Wort der Überschrift, also Version oder „Unveröffentlicht“. */
export function liesChangelog() {
  const [kopf, ...rest] = lies('CHANGELOG.md').split(/^## /m);
  const abschnitte = rest.map((stueck) => {
    const ende = stueck.indexOf('\n');
    const titel = (ende < 0 ? stueck : stueck.slice(0, ende)).trim();
    return { titel, name: titel.split(/\s/)[0], text: ende < 0 ? '' : stueck.slice(ende + 1).trim() };
  });
  return { kopf, abschnitte };
}

export function schreibeChangelog({ kopf, abschnitte }) {
  schreibe('CHANGELOG.md', `${kopf.trimEnd()}\n\n${abschnitte.map((a) => `## ${a.titel}\n\n${a.text}`.trimEnd()).join('\n\n')}\n`);
}

/** Steht außer Zwischenüberschriften und Kommentaren etwas da? */
export const hatInhalt = (text) => text.replace(/<!--[\s\S]*?-->/g, '').replace(/^#.*$/gm, '').trim() !== '';

/** Meldet Fehler, auf GitHub als Anmerkung, und bricht ab. */
export function scheitere(...fehler) {
  const vorne = process.env.GITHUB_ACTIONS ? '::error::' : 'Fehler: ';
  for (const f of fehler) console.error(vorne + f);
  process.exit(1);
}
