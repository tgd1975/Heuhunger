import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import type { Hilfetext } from '../../gemeinsam/hilfe/typen';
import { muster, schriftform, textbreite } from '../../gemeinsam/schrift/schrift';
import haupthilfe from '../hilfe.json';
import spiele from '../spiele.json';

/** Zwei Szenen von je 96 x 64 Pixeln, siehe start/seite.css. */
const BILD = { breite: 192, hoehe: 64 };
/** Kachelbreite durch die Vergrößerung der Schrift. */
const PLATZ = { titel: 288 / 3, text: 288 / 2 };

const hilfen: [string, Hilfetext][] = [
  ['Hauptseite', haupthilfe],
  ...spiele.map((s): [string, Hilfetext] => [s.id, JSON.parse(readFileSync(`${s.id}/daten/hilfe.json`, 'utf8'))]),
];

test('jeder Spielordner hat eine Kachel, und jede Kachel hat ein Spiel', () => {
  const ordner = readdirSync('.', { withFileTypes: true })
    .filter((d) => d.isDirectory() && !['dist', 'node_modules', 'public', 'impressum'].includes(d.name) && existsSync(`${d.name}/index.html`))
    .map((d) => d.name);
  expect(spiele.map((s) => s.id).sort()).toEqual(ordner.sort());
});

describe.each(spiele)('Kachel $id', ({ id, titel, text }) => {
  test('hat ein Bild in der richtigen Größe', () => {
    const png = readFileSync(`public/grafik/auswahl-${id}.png`);
    expect({ breite: png.readUInt32BE(16), hoehe: png.readUInt32BE(20) }).toEqual(BILD);
  });

  test('die Schrift passt hinein', () => {
    expect(textbreite(titel)).toBeLessThan(PLATZ.titel);
    for (const zeile of text) expect(textbreite(zeile), zeile).toBeLessThan(PLATZ.text);
    for (const z of schriftform(titel + text.join('')).replaceAll(' ', '')) expect(muster(z), z).not.toBe(muster(' '));
  });
});

describe.each(hilfen)('Hilfe %s', (_, hilfe) => {
  test('jeder Abschnitt sagt etwas, jede Tabelle ist vollständig', () => {
    expect(hilfe.titel && hilfe.einleitung).toBeTruthy();
    for (const a of hilfe.abschnitte) {
      expect(a.text ?? a.punkte ?? a.tasten, a.titel).toBeDefined();
      const breite = a.spalten?.length ?? 2;
      for (const zeile of a.tasten ?? []) expect(zeile.length, zeile.join(', ')).toBe(breite);
    }
  });
});

test('das Impressum ist von der Hauptseite aus zu finden, auch ohne JavaScript', () => {
  expect(readFileSync('index.html', 'utf8')).toContain('href="./impressum/"');
  expect(readFileSync('impressum/index.html', 'utf8')).toContain('Medieninhaber:');
});

test('vom Startbildschirm des Handys aus öffnet sich alles quer und ohne Adresszeile', () => {
  const app = JSON.parse(readFileSync('public/manifest.webmanifest', 'utf8'));
  expect(app).toMatchObject({ display: 'fullscreen', orientation: 'landscape' });
  for (const { src, sizes } of app.icons) {
    const png = readFileSync(`public/${src}`);
    expect(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`, src).toBe(sizes);
  }
  expect(readFileSync('index.html', 'utf8')).toContain('href="./manifest.webmanifest"');
  for (const { id } of spiele) expect(readFileSync(`${id}/index.html`, 'utf8'), id).toContain('href="../manifest.webmanifest"');
});
