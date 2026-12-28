import { expect, test } from 'vitest';
import ansicht from '../daten/ansicht.json';
import beute from '../daten/beute.json';
import griffe from '../daten/griffe.json';
import hilfe from '../daten/hilfe.json';
import sprueche from '../daten/sprueche.json';
import texte from '../daten/texte.json';
import bilder from '../../gemeinsam/daten/bilder.json';
import schrift from '../../gemeinsam/daten/schrift.json';
import { textbreite } from '../../gemeinsam/schrift/schrift';

/** Alle Zeichenketten aus einem beliebig verschachtelten Text-JSON. */
function sammle(wert: unknown): string[] {
  if (typeof wert === 'string') return [wert];
  return typeof wert === 'object' && wert !== null ? Object.values(wert).flatMap(sammle) : [];
}

const { vorspann, ...rest } = texte;

test.each([...sammle(rest), ...sammle(sprueche), ...vorspann.flatMap((v) => v.text)])('%s: nur Zeichen der Pixelschrift, nichts läuft über den Rand', (text) => {
  expect([...text.replace('{n}', '')].filter((z) => !(z in schrift.zeichen))).toEqual([]);
  expect(textbreite(text)).toBeLessThanOrEqual(280);
});

test('jeder Griff und der große Coup haben Name und Erklärung, höchstens drei Zeilen', () => {
  expect(Object.keys(texte.griffe).sort()).toEqual([...griffe, 'coup'].sort());
  expect(Object.keys(texte.erklaerung).sort()).toEqual([...griffe, 'coup'].sort());
  for (const zeilen of Object.values(texte.erklaerung)) expect(zeilen.length).toBeLessThanOrEqual(3);
});

test('was das Licht ruft, passt in doppelter Größe ins Bild, der Vorspann auf sein Brett', () => {
  for (const ruf of texte.licht) expect(textbreite(ruf) * 2).toBeLessThanOrEqual(310);
  for (const zeile of vorspann.flatMap((v) => v.text)) expect(textbreite(zeile)).toBeLessThanOrEqual(256);
});

test('kein sichtbarer Text redet vom Griff', () => {
  for (const text of [...sammle(texte), ...sammle(sprueche), ...sammle(hilfe)]) expect(text).not.toMatch(/griff/i);
});

test('das Festessen hat für jedes Stück ein Bild', () => {
  for (const { bild } of ansicht.festessen.beute) expect(bild in bilder, bild).toBe(true);
});

test('jedes Gemüse hat ein Bild, beim Schnappen wird es immer kleiner', () => {
  const namen = [...beute.schnappen, ...beute.tragen].map((b) => b.bild);
  for (const name of [...namen, ...beute.schleichen]) expect(name in bilder, name).toBe(true);
  const flaechen = beute.schnappen.map((b) => b.b * b.h);
  expect([...flaechen].sort((a, b) => b - a)).toEqual(flaechen);
});
