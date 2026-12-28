import { existsSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import geraeusche from '../../gemeinsam/daten/geraeusche.json';
import schrift from '../../gemeinsam/daten/schrift.json';
import { schriftform, textbreite } from '../../gemeinsam/schrift/schrift';
import ansicht from '../daten/ansicht.json';
import belegung from '../daten/belegung.json';
import bilder from '../daten/bilder.json';
import hilfe from '../daten/hilfe.json';
import hinweise from '../daten/hinweise.json';
import knoepfe from '../daten/knoepfe.json';
import moebel from '../daten/moebel.json';
import texte from '../daten/texte.json';
import { LEVEL } from '../src/leveldaten';
import { DINGE, WERTE } from '../src/welt/werte';

/** Alle Zeichenketten aus einem beliebig verschachtelten Text-JSON. */
function sammle(wert: unknown): string[] {
  if (typeof wert === 'string') return [wert];
  return typeof wert === 'object' && wert !== null ? Object.values(wert).flatMap(sammle) : [];
}

const namen: Record<string, string>[] = [...Object.values(belegung.namen), belegung.namenZuZweit];
const mitNamen = (text: string): string[] => namen.map((n) => text.replace(/\{(\w+)\}/g, (_, was: string) => `[${n[was]}]`));
const hinweistexte = [...Object.values(hinweise.tage).flat(), ...hinweise.duell].map((h) => h.text).concat(Object.values(hinweise.anlass)).flatMap(mitNamen);
const TAFEL = 176 - 24;

describe('Texte', () => {
  test.each([...sammle(texte), ...sammle(belegung.legende), ...sammle(knoepfe.allein.map((k) => k.text ?? '')), ...LEVEL.flatMap((l) => [l.tag, l.name]), ...hinweistexte])(
    '%s: nur Zeichen der Pixelschrift, nichts läuft über den Rand',
    (text) => {
      expect([...schriftform(text.replace('{n}', ''))].filter((z) => !(z in schrift.zeichen))).toEqual([]);
      expect(text).not.toContain('undefined');
      expect(textbreite(text)).toBeLessThanOrEqual(296);
    },
  );

  test('was auf den Tafeln steht, passt darauf', () => {
    const { muffin, brownie, duell, am_handy } = texte.menue;
    for (const t of [muffin, brownie, duell].flatMap((z) => [z.titel, z.text]).concat(am_handy, LEVEL.map((l) => l.name))) expect(textbreite(t), t).toBeLessThanOrEqual(TAFEL);
    for (const t of [...Object.values(texte.kommentar), texte.ergebnis.rekord]) expect(textbreite(t), t).toBeLessThanOrEqual(214 - 12);
    for (const t of Object.values(texte.urteil)) expect(textbreite(`99999 PUNKTE, ${t}`)).toBeLessThanOrEqual(TAFEL);
  });
});

test('Hinweis und Hilfe nennen die Abzüge, die wirklich gelten', () => {
  const { bett, rest } = WERTE.punkte;
  expect(hinweise.anlass.stopft).toBe(`KOSTET ${bett} PUNKTE. LIEGEN LASSEN KOSTET ${rest}`);
  expect(sammle(hilfe).join(' ')).toContain(`das kostet aber ${bett} Punkte je Ding. Liegen lassen kostet ${rest}.`);
});

describe('Bausteine', () => {
  test('jedes Ding hat ein Bild, jedes Möbel ein Schild und beide Größen', () => {
    expect([...bilder.ding.folge].sort()).toEqual(Object.keys(DINGE).sort());
    for (const art of Object.keys(bilder.moebelhoehe)) {
      expect(DINGE[(ansicht.schilder as Record<string, string>)[art]].sorte).toBe((moebel.nimmt as Record<string, string | null>)[art]);
      for (const plan of ['allein', 'halb']) expect(existsSync(`public/grafik/saustall-${art}-${plan}.png`), art).toBe(true);
    }
  });

  test('Möbel stehen nebeneinander, in der Hälfte bleibt das Klebeband frei', () => {
    for (const [plan, breite] of [['allein', 320], ['halb', 160]] as const) {
      const reihe = Object.values(moebel[plan]).sort((a, b) => a.x - b.x);
      reihe.forEach((m, i) => expect(m.x + m.b).toBeLessThanOrEqual(reihe[i + 1]?.x ?? breite));
    }
  });

  test('vor jedes Möbel kann man sich stellen', () => {
    const { rand } = WERTE.zimmer;
    for (const [plan, bis] of [['allein', 320 - rand], ['halb', 160 - rand]] as const) {
      for (const m of Object.values(moebel[plan])) expect(Math.min(bis, m.x + m.b) - Math.max(rand, m.x), JSON.stringify(m)).toBeGreaterThanOrEqual(16);
    }
  });

  test('alle Klänge gibt es', () => {
    for (const k of ['korb', 'klappert', 'stopft', 'tuer', 'sprung', 'landet', 'leckerli', 'plumps', 'schwupp', 'ente', 'warnt', 'fertig', 'mutlos', 'blase_1', 'blase_5']) expect(k in geraeusche, k).toBe(true);
  });

  test('zu zweit kommen sich die Tastenhälften nicht in die Quere', () => {
    for (const taste of Object.keys(belegung.links)) expect(taste in belegung.rechts).toBe(false);
  });
});
