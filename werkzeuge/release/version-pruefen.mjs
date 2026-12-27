/**
 * Prüft, ob der ausgecheckte Stand als neues Release hinausdarf. Braucht alle Tags.
 * Aufruf: node werkzeuge/release/version-pruefen.mjs
 *         node werkzeuge/release/version-pruefen.mjs --auszug <Datei>   nur den CHANGELOG-Abschnitt herausschreiben
 * Auf GitHub steht die Version danach in der Ausgabe `version` des Schritts.
 */
import { appendFileSync, writeFileSync } from 'node:fs';
import { hatInhalt, lies, liesChangelog, letzteVersion, paketVersion, scheitere, vergleiche, veroeffentlichte, zerlege } from './gemeinsam.mjs';

const version = paketVersion();
const abschnitt = liesChangelog().abschnitte.find((a) => a.name === version);

if (process.argv[2] === '--auszug') {
  if (!abschnitt || !process.argv[3]) scheitere(`Kein CHANGELOG-Abschnitt für ${version} oder keine Zieldatei angegeben.`);
  writeFileSync(process.argv[3], `${abschnitt.text}\n`);
  process.exit(0);
}

if (!zerlege(version)) scheitere(`„${version}“ in package.json hat nicht die Form MAJOR.MINOR.FIX.`);

const fehler = [];
const letzte = letzteVersion();
if (veroeffentlichte().includes(version)) {
  fehler.push(`Version ${version} ist schon veröffentlicht (Tag v${version}). Es wird nichts überschrieben. Auf main eine neue Version setzen, siehe docs/ablauf.md.`);
} else if (letzte && vergleiche(version, letzte) < 0) {
  fehler.push(`Version ${version} ist niedriger als das letzte Release ${letzte}.`);
}
const sperre = JSON.parse(lies('package-lock.json'));
if (sperre.version !== version || sperre.packages?.['']?.version !== version) {
  fehler.push(`package-lock.json nennt nicht ${version}. Die Version mit version-setzen.mjs setzen.`);
}
if (!abschnitt || !hatInhalt(abschnitt.text)) fehler.push(`Im CHANGELOG fehlt ein ausgefüllter Abschnitt „## ${version} – Datum“.`);
if (fehler.length) scheitere(...fehler);

if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `version=${version}\n`);
console.log(`Version ${version} ist bereit (letztes Release: ${letzte ?? 'keines'}).`);
