/**
 * Schlägt aus den Commits seit dem letzten Release die nächste Version vor.
 * Aufruf: node werkzeuge/release/naechste-version.mjs
 * Der Vorschlag ersetzt nicht den Blick in docs/versionierung.md.
 */
import { erhoehe, git, letzteVersion, paketVersion, zerlege } from './gemeinsam.mjs';

const STUFE = { bruch: 'major', neu: 'minor', fix: 'fix', technik: 'fix', doku: undefined };
const RANG = [undefined, 'fix', 'minor', 'major'];

const letzte = letzteVersion();
if (!letzte) {
  console.log(`Noch kein Release. Vorschlag: ${paketVersion()} (steht in package.json)`);
  process.exit(0);
}

const commits = git('log', '--no-merges', '--format=%h%x09%s', `v${letzte}..HEAD`)
  .split('\n')
  .filter(Boolean)
  .map((zeile) => {
    const [kurz, ...rest] = zeile.split('\t');
    const betreff = rest.join(' ');
    const praefix = /^(bruch|neu|fix|technik|doku)(\([^)]*\))?:/i.exec(betreff)?.[1].toLowerCase();
    return { kurz, betreff, praefix, stufe: praefix ? STUFE[praefix] : 'fix' };
  });

if (commits.length === 0) {
  console.log(`Seit ${letzte} gibt es keine Commits. Kein Release nötig.`);
  process.exit(0);
}

const hoechste = RANG[Math.max(...commits.map((c) => RANG.indexOf(c.stufe)))];
const ohne = commits.filter((c) => !c.praefix);
const liste = (auswahl) => auswahl.forEach((c) => console.log(`  ${c.kurz} ${c.betreff}`));

console.log(`Letztes Release: ${letzte}, seither ${commits.length} Commits.`);
if (!hoechste) {
  console.log('Nur Dokumentation. Kein Release nötig.');
  process.exit(0);
}

// Vor 1.0.0 hebt ein Bruch nur MINOR: 1.0.0 ist eine bewusste Entscheidung.
const vorEins = zerlege(letzte)[0] === 0;
const stufe = hoechste === 'major' && vorEins ? 'minor' : hoechste;
console.log(`Vorschlag: ${erhoehe(letzte, stufe)} (${stufe.toUpperCase()})`);
if (stufe !== hoechste) console.log('Ein Bruch hebt vor 1.0.0 nur MINOR. Im CHANGELOG deutlich dazuschreiben.');
console.log('Ausschlaggebend:');
liste(commits.filter((c) => c.stufe === hoechste));
if (ohne.length) {
  console.log('Ohne Präfix, als FIX gezählt, bitte selbst ansehen:');
  liste(ohne);
}
