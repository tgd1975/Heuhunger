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
import { steuerungszeilen } from '../src/steuerungstext';
import { mit } from '../src/texte';
import type { Spielart, Wer } from '../src/welt/typen';
import { wochenmasse } from '../src/wochenmasse';
import { DINGE, WERTE } from '../src/welt/werte';

/** Alle Zeichenketten aus einem beliebig verschachtelten Text-JSON. */
function sammle(wert: unknown): string[] {
  if (typeof wert === 'string') return [wert];
  return typeof wert === 'object' && wert !== null ? Object.values(wert).flatMap(sammle) : [];
}

const namen: Record<string, string>[] = [...Object.values(belegung.namen), belegung.namenZuZweit];
const mitNamen = (text: string): string[] => namen.map((n) => text.replace(/\{(\w+)\}/g, (_, was: string) => `[${n[was]}]`));
const hinweistexte = [...Object.values(hinweise.tage).flat(), ...hinweise.duell, ...hinweise.miteinander].map((h) => h.text).concat(Object.values(hinweise.anlass)).flatMap(mitNamen);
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
    const { muffin, brownie, miteinander, duell, woche, einzeln, am_handy, wie_lang } = texte.menue;
    const zeilen = [muffin, brownie, miteinander, duell, woche, einzeln].flatMap((z) => [z.titel, mit(z.text, 10)]);
    for (const t of zeilen.concat(am_handy, wie_lang, LEVEL.map((l) => l.name))) expect(textbreite(t), t).toBeLessThanOrEqual(TAFEL);
    for (const t of [...Object.values(texte.kommentar), texte.ergebnis.rekord]) expect(textbreite(t), t).toBeLessThanOrEqual(214 - 12);
    for (const t of Object.values(texte.urteil)) expect(textbreite(`99999 PUNKTE, ${t}`)).toBeLessThanOrEqual(TAFEL);
  });

  test('die Wochentafel passt ins Bild, auch mit zehn Tagen, und ihre Texte auf die Tafel', () => {
    for (let tage = 1; tage <= 10; tage++) {
      const { zeile, hoehe } = wochenmasse(tage);
      expect(zeile, `${tage} Tage`).toBeGreaterThan(schrift.hoehe);
      expect(hoehe, `${tage} Tage`).toBeLessThanOrEqual(180);
    }
    const { sieg, punkte_entscheiden } = texte.woche;
    for (const t of [mit(sieg, texte.figuren.brownie), punkte_entscheiden, texte.duell.gleich_text]) expect(textbreite(t), t).toBeLessThanOrEqual(ansicht.wochentafel.breite - 12);
    // Zwischen den Punkten links und rechts
    for (const t of [texte.woche.tage, texte.ergebnis.doppelt, ...LEVEL.map((l) => l.tag)]) expect(textbreite(t), t).toBeLessThanOrEqual(100);
  });
});

describe('Steuerung vor dem ersten Tag', () => {
  const { breite, textX, spalten } = ansicht.steuerungstafel;
  const runden: [string, Wer[], Spielart?][] = [
    ['muffin', ['muffin']],
    ['brownie', ['brownie']],
    ['gegeneinander', ['muffin', 'brownie']],
    ['miteinander', ['brownie', 'muffin'], 'miteinander'],
  ];
  const faelle = runden.flatMap(([name, wer, art]) => (['tastatur', 'gamepad', 'touch'] as const).map((geraet) => [name, geraet, wer, art] as const));

  test.each(faelle)('%s, %s: jede Tat hat Taste und Erklärung, und alles passt auf die Tafel', (_, geraet, wer, art) => {
    const zeilen = steuerungszeilen(wer, geraet, art);
    expect(zeilen.map((z) => z.name)).toEqual(['LAUFEN', 'SPRINGEN', 'WEG DAMIT', 'AUFHEBEN']);
    for (const z of zeilen) {
      expect(z.tasten).toHaveLength(wer.length > 1 && geraet === 'tastatur' ? 2 : 1);
      expect(textX + textbreite(z.name)).toBeLessThan(spalten[0]);
      z.tasten.forEach((t, i) => {
        expect(t).toBeTruthy();
        expect(spalten[i] + textbreite(t), t).toBeLessThan(z.tasten[i + 1] ? spalten[i + 1] : breite - 4);
      });
      expect(textX + textbreite(z.wozu), z.wozu).toBeLessThan(breite - 4);
    }
  });

  test('miteinander kommt das Zuwerfen vor, gegeneinander nicht', () => {
    const [m, g] = [steuerungszeilen(['muffin', 'brownie'], 'tastatur', 'miteinander'), steuerungszeilen(['muffin', 'brownie'], 'tastatur')];
    expect(m[2].wozu).toContain('ZUWERFEN');
    expect(g[2].wozu).toBe(texte.steuerung.wozu.tun);
    expect(textbreite(texte.steuerung.miteinander.merke)).toBeLessThan(ansicht.steuerungstafel.breite - 8);
  });

  test('Muffin und Brownie bekommen ihre eigene Erklärung', () => {
    const [m, b] = [steuerungszeilen(['muffin'], 'tastatur'), steuerungszeilen(['brownie'], 'tastatur')];
    expect(m[3].wozu).not.toBe(b[3].wozu);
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
    for (const k of ['korb', 'klappert', 'stopft', 'tuer', 'sprung', 'landet', 'leckerli', 'plumps', 'schwupp', 'ente', 'warnt', 'fertig', 'mutlos', 'blase_1', 'blase_5', 'roboter', 'saugt', 'fuesse_warnung', 'stampft', 'blase_hupf', 'telefon', 'geschnuppert', 'federt']) expect(k in geraeusche, k).toBe(true);
  });

  test('zu zweit kommen sich die Tastenhälften nicht in die Quere', () => {
    for (const taste of Object.keys(belegung.links)) expect(taste in belegung.rechts).toBe(false);
  });
});
