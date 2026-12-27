import { describe, expect, test } from 'vitest';
import sprueche from '../daten/sprueche.json';
import stufen from '../daten/stufen.json';
import texte from '../daten/texte.json';
import zeichen from '../daten/zeichen.json';
import spiele from '../../start/spiele.json';
import schrift from '../../gemeinsam/daten/schrift.json';
import { textbreite } from '../../gemeinsam/schrift/schrift';
import { LEERTASTE, SAETZE } from '../src/regeln/Satz';
import { ALLE_SAETZE } from './hilfen';

/** Alle Zeichenketten aus einem beliebig verschachtelten Text-JSON. */
function sammle(wert: unknown): string[] {
  if (typeof wert === 'string') return [wert];
  return typeof wert === 'object' && wert !== null ? Object.values(wert).flatMap(sammle) : [];
}

describe('Texte', () => {
  test.each([...sammle(texte), ...sammle(sprueche)])('%s: nur Zeichen der Pixelschrift, nichts läuft über den Rand', (text) => {
    expect([...text.replace('{n}', '')].filter((z) => !(z in schrift.zeichen))).toEqual([]);
    expect(textbreite(text)).toBeLessThanOrEqual(276);
  });

  test('jede Stufe hat Name, Beschreibung und Erklärung', () => {
    const ids = stufen.map((s) => s.id).sort();
    expect(Object.keys(texte.stufen).sort()).toEqual(ids);
    expect(Object.keys(texte.erklaerung).sort()).toEqual(ids);
    for (const zeilen of Object.values(texte.erklaerung)) expect(zeilen.length).toBeLessThanOrEqual(3);
  });

  test('jeder Tastensatz hat seine Texte, Name und Zweck gehen sich zwischen den Pfeilen aus', () => {
    expect(Object.keys(texte.saetze).sort()).toEqual([...SAETZE].sort());
    for (const { name, zweck } of Object.values(texte.saetze)) for (const t of [name, zweck]) expect(textbreite(t)).toBeLessThan(200);
  });
});

test('jede Taste lässt sich beschriften: als Buchstabe, als eigenes Zeichen oder als Leertaste', () => {
  for (const [, satz] of ALLE_SAETZE) {
    for (const t of satz.tasten) expect(t === LEERTASTE || t in zeichen || (t.length === 1 && t in schrift.zeichen), t).toBe(true);
  }
  for (const { gross, klein } of Object.values(zeichen)) {
    for (const bild of [gross, klein]) expect(new Set(bild.map((r) => r.length)).size).toBe(1);
    expect(gross.length).toBeLessThanOrEqual(12);
  }
});

test('steht auf der Auswahlseite', () => {
  expect(spiele.map((s) => s.id)).toContain('kuckuck-im-heu');
});
