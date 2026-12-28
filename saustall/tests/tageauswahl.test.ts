import { describe, expect, test } from 'vitest';
import schrift from '../../gemeinsam/daten/schrift.json';
import { textbreite } from '../../gemeinsam/schrift/schrift';
import ansicht from '../daten/ansicht.json';
import texte from '../daten/texte.json';
import { LEVEL } from '../src/leveldaten';
import type { Richtung } from '../../gemeinsam/oberflaeche/Auswahl';
import { nachbar, plane } from '../src/oberflaeche/tageplan';
import { mit } from '../src/texte';

/** Die ganze Woche aus dem Konzept: Dafür muss die Auswahl schon reichen. */
const ZEHN = ['MONTAG', 'DIENSTAG', 'MITTWOCH', 'DONNERSTAG', 'FREITAG', 'FREITAGNACHT', 'SAMSTAG', 'SAMSTAGABEND', 'SONNTAG', 'SONNTAGMITTAG'];
const RICHTUNGEN: Richtung[] = ['hoch', 'runter', 'links', 'rechts'];
const { breite, oben } = ansicht.tageauswahl;
const anzahlen = [3, LEVEL.length, 10];

describe('Auswahl der Tage', () => {
  test.each(anzahlen)('mit %i Tagen: zwei Spalten zu fünf, nichts übereinander und alles im Bild', (n) => {
    const { felder, infoY, hoehe } = plane(n);
    expect(felder).toHaveLength(n + 1);
    expect(felder.slice(0, n).map((f) => f.spalte)).toEqual(Array.from({ length: n }, (_, i) => Math.floor(i / 5)));
    for (const [i, a] of felder.entries()) {
      expect(a.x + a.b).toBeLessThanOrEqual(breite);
      for (const b of felder.slice(i + 1)) expect(a.x + a.b <= b.x || b.x + b.b <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y, `${i}`).toBe(true);
    }
    // Die zwei Zeilen zum gewählten Tag liegen zwischen den Tagen und „Zurück“.
    expect(infoY).toBeGreaterThanOrEqual(Math.max(...felder.slice(0, n).map((f) => f.y + f.h)));
    expect(infoY + 9 + schrift.hoehe).toBeLessThanOrEqual(felder[n].y);
    expect(oben + hoehe).toBeLessThanOrEqual(180);
  });

  test('ein Tag bleibt an seinem Platz, wenn neue dazukommen', () => {
    const orte = (n: number): number[][] => plane(n).felder.slice(0, n).map((f) => [f.x, f.y]);
    expect(orte(10).slice(0, LEVEL.length)).toEqual(orte(LEVEL.length));
  });

  test('alle Namen und Zeilen passen', () => {
    const [feld] = plane(10).felder;
    for (const tag of ZEHN) expect(textbreite(tag), tag).toBeLessThanOrEqual(feld.b - 10);
    for (const l of LEVEL) expect(textbreite(l.name), l.name).toBeLessThanOrEqual(breite - 8);
    for (const tag of ZEHN) expect(textbreite(mit(texte.menue.gesperrt, tag)), tag).toBeLessThanOrEqual(breite - 8);
    for (const u of Object.values(texte.urteil)) expect(textbreite(`${mit(texte.menue.best, 99999)}, ${u}`)).toBeLessThanOrEqual(breite - 8);
  });

  test.each(anzahlen)('mit %i Tagen kommt man mit den Pfeiltasten überall hin und wieder weg', (n) => {
    const plan = plane(n);
    for (let von = 0; von <= n; von++) {
      const erreicht = new Set([von]);
      for (const i of erreicht) for (const r of RICHTUNGEN) erreicht.add(nachbar(plan, i, r));
      expect(erreicht.size, `von ${von}`).toBe(n + 1);
    }
  });

  test('links und rechts wechseln die Spalte, hinauf und hinunter geht es rundherum über „Zurück“', () => {
    const plan = plane(10);
    expect([nachbar(plan, 2, 'rechts'), nachbar(plan, 7, 'links'), nachbar(plan, 2, 'links'), nachbar(plan, 7, 'rechts')]).toEqual([7, 2, 7, 2]);
    expect([nachbar(plan, 4, 'runter'), nachbar(plan, 10, 'runter'), nachbar(plan, 0, 'hoch'), nachbar(plan, 9, 'runter')]).toEqual([10, 0, 10, 10]);
    expect([nachbar(plan, 10, 'links'), nachbar(plan, 10, 'rechts')]).toEqual([10, 10]);
    // Steht rechts erst ein Tag, führt jede Zeile dorthin.
    expect([0, 3, 4].map((i) => nachbar(plane(6), i, 'rechts'))).toEqual([5, 5, 5]);
  });
});
