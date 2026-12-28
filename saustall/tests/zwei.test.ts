import { describe, expect, test } from 'vitest';
import { LEVEL } from '../src/leveldaten';
import { plane, type Tropfen } from '../src/welt/Regen';
import { WERTE } from '../src/welt/werte';
import { LEER } from './hilfen';

/** Breite und Faktor, wie allein, miteinander und in der Hälfte gegeneinander */
const BEREICHE = [['allein', 288, 1], ['miteinander', 288, WERTE.miteinander.mehr], ['gegeneinander', 128, 1]] as const;
const paare = (liste: Tropfen[]): [Tropfen, Tropfen][] => liste.flatMap((t, i) => (liste[i - 1]?.ab === t.ab ? [[liste[i - 1], t] as [Tropfen, Tropfen]] : []));

describe.each(LEVEL.filter((l) => l.zwei).map((l) => [l.tag, l] as const))('%s: zwei werfen gleichzeitig', (_, level) => {
  test.each(BEREICHE)('%s: etwa jedes vierte Mal zwei Dinge, weit genug auseinander', (__, breite, mehr) => {
    const liste = plane(level, breite, mehr);
    expect(liste).toHaveLength(Math.round(level.anzahl * mehr));
    const zusammen = paare(liste);
    const anteil = zusammen.length / (liste.length - zusammen.length);
    expect(anteil).toBeGreaterThan(0.18);
    expect(anteil).toBeLessThan(0.36);
    for (const [a, b] of zusammen) {
      expect(Math.abs(a.ort - b.ort) * breite).toBeGreaterThanOrEqual(WERTE.zwei.abstand);
      expect(a.was).not.toBe(b.was);
    }
    // Nie drei auf einmal
    liste.forEach((t, i) => expect(liste[i + 2]?.ab).not.toBe(t.ab));
  });
});

test('ohne zwei Werfer kommt nie etwas gleichzeitig', () => {
  for (const level of [...LEVEL.filter((l) => !l.zwei), LEER]) for (const [, breite, mehr] of BEREICHE) expect(paare(plane(level, breite, mehr))).toEqual([]);
});
