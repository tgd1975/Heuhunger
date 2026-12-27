import { describe, expect, test } from 'vitest';
import loecher from '../daten/loecher.json';
import nachbarn from '../daten/nachbarn.json';
import regeln from '../daten/regeln.json';
import sprueche from '../daten/sprueche.json';
import stufen from '../daten/stufen.json';
import tasten from '../daten/tasten.json';
import texte from '../daten/texte.json';
import spiele from '../../start/spiele.json';
import schrift from '../../gemeinsam/daten/schrift.json';
import { textbreite } from '../../gemeinsam/schrift/schrift';
import { TASTEN } from '../src/regeln/typen';

/** Alle Zeichenketten aus einem beliebig verschachtelten Text-JSON. */
function sammle(wert: unknown): string[] {
  if (typeof wert === 'string') return [wert];
  return typeof wert === 'object' && wert !== null ? Object.values(wert).flatMap(sammle) : [];
}

describe('Texte', () => {
  test.each([...sammle(texte), ...sammle(sprueche)])('%s: nur Zeichen der Pixelschrift, nichts läuft über den Rand', (text) => {
    expect([...text.replace('{n}', '')].filter((z) => !(z in schrift.zeichen))).toEqual([]);
    expect(textbreite(text)).toBeLessThanOrEqual(272);
  });

  test('jede Stufe hat Name, Beschreibung und Erklärung', () => {
    const ids = stufen.map((s) => s.id).sort();
    expect(Object.keys(texte.stufen).sort()).toEqual(ids);
    expect(Object.keys(texte.erklaerung).sort()).toEqual(ids);
    for (const zeilen of Object.values(texte.erklaerung)) expect(zeilen.length).toBeLessThanOrEqual(3);
  });
});

describe('Tasten', () => {
  test('Löcher, Belegung und Nachbarn kennen dieselben sieben Tasten', () => {
    for (const daten of [loecher.orte, tasten, nachbarn]) expect(Object.keys(daten).sort()).toEqual([...TASTEN].sort());
    for (const t of TASTEN) expect(tasten[t].code).toBe(`Key${t}`);
  });

  test('die Löcher liegen wie auf der Tastatur', () => {
    const { orte } = loecher;
    for (const reihe of ['QWER', 'ASD']) {
      const xs = [...reihe].map((t) => orte[t as 'Q'][0]);
      expect(xs).toEqual([...xs].sort((a, b) => a - b));
    }
    expect(orte.A[0]).toBeGreaterThan(orte.Q[0]);
    expect(orte.A[0]).toBeLessThan(orte.W[0]);
    expect(orte.A[1]).toBeGreaterThan(orte.Q[1]);
  });

  test('Nachbarn gelten in beide Richtungen', () => {
    for (const [t, liste] of Object.entries(nachbarn)) for (const n of liste) expect(nachbarn[n as 'Q'], `${n} neben ${t}`).toContain(t);
  });

  test('neben einer gehaltenen Taste kommt nur dran, was ein anderer Finger drückt', () => {
    for (const [t, dazu] of Object.entries(regeln.zuZweit.dazu)) {
      for (const d of dazu) expect(tasten[d as 'Q'].finger, `${d} neben ${t}`).not.toBe(tasten[t as 'Q'].finger);
    }
  });
});

test('steht auf der Auswahlseite', () => {
  expect(spiele.map((s) => s.id)).toContain('kuckuck-im-heu');
});
