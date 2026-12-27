import { describe, expect, test } from 'vitest';
import spiele from '../../start/spiele.json';
import bilder from '../../gemeinsam/daten/bilder.json';
import geraeusche from '../../gemeinsam/daten/geraeusche.json';
import musik from '../../gemeinsam/daten/musik.json';
import schrift from '../../gemeinsam/daten/schrift.json';
import { lesePartitur } from '../../gemeinsam/ton/partitur';
import { schriftform, textbreite } from '../../gemeinsam/schrift/schrift';
import belegung from '../daten/belegung.json';
import futter from '../daten/futter.json';
import hinweise from '../daten/hinweise.json';
import knoepfe from '../daten/knoepfe.json';
import texte from '../daten/texte.json';
import { LEVEL } from '../src/leveldaten';

/** Alle Zeichenketten aus einem beliebig verschachtelten Text-JSON. */
function sammle(wert: unknown): string[] {
  if (typeof wert === 'string') return [wert];
  return typeof wert === 'object' && wert !== null ? Object.values(wert).flatMap(sammle) : [];
}

const namen = [...Object.values(belegung.namen), belegung.namenZuZweit];
const mitNamen = (text: string): string[] => namen.map((n) => text.replace(/\{(\w+)\}/g, (_, was: string) => `[${(n as Record<string, string>)[was]}]`));

describe('Texte', () => {
  test.each([
    ...sammle(texte),
    ...sammle(belegung.legende),
    ...LEVEL.map((l) => l.name),
    ...[...Object.values(hinweise.level).flat(), hinweise.wickelt].flatMap((h) => mitNamen(h.text)),
    ...sammle([knoepfe.allein, knoepfe.zuzweit].map((l) => l.map((k) => k.text ?? ''))),
  ])('%s: nur Zeichen der Pixelschrift, nichts läuft über den Rand', (text) => {
    expect([...schriftform(text.replace('{n}', ''))].filter((z) => !(z in schrift.zeichen))).toEqual([]);
    expect(textbreite(text)).toBeLessThanOrEqual(296);
  });
});

describe('Bausteine', () => {
  test('jedes Futter hat ein Bild, jede Kettenstufe einen Ton', () => {
    for (const f of [...futter.stufen, futter.leckerli]) expect(f.bild in bilder).toBe(true);
    for (let i = 1; i <= 8; i++) expect(`blase_${i}` in geraeusche).toBe(true);
    for (const name of ['nieser_muffin', 'nieser_brownie', 'blase_faengt', 'blase_hupf', 'blase_wickelt', 'blase_von_selbst']) expect(name in geraeusche).toBe(true);
  });

  test('das Musikstück geht in allen Stimmen auf', () => {
    const { badetag } = musik.stuecke;
    expect(() => lesePartitur(badetag, musik)).not.toThrow();
    for (const stimme of ['melodie', 'begleitung', 'bass', 'schlagwerk'] as const) {
      expect(badetag[stimme]).toHaveLength(badetag.akkorde.length);
      for (const takt of badetag[stimme]) expect(takt.split(' ').reduce((s, n) => s + Number(n.split(':')[1]), 0), takt).toBe(badetag.takt);
    }
  });

  test('zu zweit kommen sich die Tastenhälften nicht in die Quere', () => {
    for (const taste of Object.keys(belegung.links)) expect(taste in belegung.rechts).toBe(false);
  });

  test('steht auf der Auswahlseite', () => {
    expect(spiele.map((s) => s.id)).toContain('hatschi');
  });
});
