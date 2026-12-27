/**
 * Setzt die Version in package.json und package-lock.json und macht im CHANGELOG
 * aus „Unveröffentlicht“ den Abschnitt dieser Version.
 * Aufruf: node werkzeuge/release/version-setzen.mjs <X.Y.Z | major | minor | fix>
 */
import {
  OFFEN, erhoehe, hatInhalt, letzteVersion, lies, liesChangelog, paketVersion, scheitere, schreibe, schreibeChangelog,
  vergleiche, zerlege,
} from './gemeinsam.mjs';

const wunsch = process.argv[2];
const letzte = letzteVersion();
const version = ['major', 'minor', 'fix'].includes(wunsch) ? erhoehe(letzte ?? paketVersion(), wunsch) : wunsch;

if (!zerlege(version)) scheitere('Aufruf: version-setzen.mjs <X.Y.Z | major | minor | fix>');
if (letzte && vergleiche(version, letzte) <= 0) scheitere(`${version} ist nicht höher als das letzte Release ${letzte}.`);

const changelog = liesChangelog();
const offen = changelog.abschnitte.find((a) => a.name === OFFEN);
if (!offen || !hatInhalt(offen.text)) scheitere(`Im CHANGELOG steht unter „${OFFEN}“ nichts.`);
if (changelog.abschnitte.some((a) => a.name === version)) scheitere(`Im CHANGELOG gibt es ${version} schon.`);

for (const datei of ['package.json', 'package-lock.json']) {
  const inhalt = JSON.parse(lies(datei));
  inhalt.version = version;
  if (inhalt.packages?.['']) inhalt.packages[''].version = version;
  schreibe(datei, `${JSON.stringify(inhalt, null, 2)}\n`);
}

const heute = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Vienna' }).format(new Date());
const platz = changelog.abschnitte.indexOf(offen);
changelog.abschnitte.splice(platz, 1, { titel: OFFEN, text: '' }, { titel: `${version} – ${heute}`, text: offen.text });
schreibeChangelog(changelog);
console.log(`Version ${version} gesetzt: package.json, package-lock.json, CHANGELOG.md. Bitte ansehen und committen.`);
