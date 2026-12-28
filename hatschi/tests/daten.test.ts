import { describe, expect, test } from 'vitest';
import spiele from '../../start/spiele.json';
import bilder from '../../gemeinsam/daten/bilder.json';
import geraeusche from '../../gemeinsam/daten/geraeusche.json';
import musik from '../../gemeinsam/daten/musik.json';
import schrift from '../../gemeinsam/daten/schrift.json';
import { lesePartitur } from '../../gemeinsam/ton/partitur';
import { schriftform, textbreite } from '../../gemeinsam/schrift/schrift';
import auftritte from '../daten/auftritte.json';
import belegung from '../daten/belegung.json';
import futter from '../daten/futter.json';
import hinweise from '../daten/hinweise.json';
import knoepfe from '../daten/knoepfe.json';
import texte from '../daten/texte.json';
import { BONUS, LEVEL } from '../src/leveldaten';
import { musikFuer } from '../src/zimmer';

/** Alle Zeichenketten aus einem beliebig verschachtelten Text-JSON. */
function sammle(wert: unknown): string[] {
  if (typeof wert === 'string') return [wert];
  return typeof wert === 'object' && wert !== null ? Object.values(wert).flatMap(sammle) : [];
}

const NEUE_KLAENGE = ['nieser_muffin', 'nieser_brownie', 'blase_faengt', 'blase_hupf', 'blase_wickelt', 'blase_von_selbst', 'schwall', 'foehn', 'buchstabe', 'warnt', 'schnalzt', 'stampft', 'trifft', 'besiegt', 'blase_klebt', 'ente', 'schwupp', 'knirscht', 'broeselt', 'federt', 'umschwung', 'waechst'];

const namen = [...Object.values(belegung.namen), belegung.namenZuZweit];
const mitNamen = (text: string): string[] => namen.map((n) => text.replace(/\{(\w+)\}/g, (_, was: string) => `[${(n as Record<string, string>)[was]}]`));

describe('Texte', () => {
  test.each([
    ...sammle(texte),
    ...sammle({ ...auftritte, hinweis: '' }),
    ...sammle(belegung.legende),
    ...LEVEL.map((l) => l.name),
    ...[...Object.values(hinweise.level).flat().map((h) => h.text), ...Object.values(hinweise.anlass)].flatMap(mitNamen),
    ...sammle([knoepfe.allein, knoepfe.zuzweit].map((l) => l.map((k) => k.text ?? ''))),
  ])('%s: nur Zeichen der Pixelschrift, nichts läuft über den Rand', (text) => {
    expect([...schriftform(text.replace('{n}', ''))].filter((z) => !(z in schrift.zeichen))).toEqual([]);
    expect(textbreite(text)).toBeLessThanOrEqual(296);
  });
});

test('vor jedem Boss gibt es einen Auftritt, und der passt auf die Tafel', () => {
  const bosse = LEVEL.filter((l) => l.karte.some((z) => /[KO]/.test(z))).map((l) => l.id);
  expect(Object.keys(auftritte.level)).toEqual(bosse);
  for (const schritte of Object.values(auftritte.level)) {
    expect(schritte[0].zeigt).toBe('kommt');
    for (const { zeigt, text } of schritte) {
      expect(zeigt in auftritte.dauer).toBe(true);
      expect(text.length).toBeLessThanOrEqual(2);
      for (const zeile of text) expect(textbreite(zeile), zeile).toBeLessThanOrEqual(280);
    }
  }
});

describe('Bausteine', () => {
  test('jedes Futter hat ein Bild, jede Kettenstufe einen Ton', () => {
    for (const f of [...futter.stufen, futter.leckerli]) expect(f.bild in bilder).toBe(true);
    for (let i = 1; i <= 8; i++) expect(`blase_${i}` in geraeusche).toBe(true);
    for (const name of NEUE_KLAENGE) expect(name in geraeusche).toBe(true);
  });

  test.each([...new Set([...LEVEL, BONUS].map((l) => musikFuer(l.id))), 'abspann'])('das Musikstück %s geht in allen Stimmen auf', (name) => {
    const stueck = (musik.stuecke as Record<string, typeof musik.stuecke.badetag>)[name];
    expect(() => lesePartitur(stueck, musik)).not.toThrow();
    for (const stimme of ['melodie', 'begleitung', 'bass', 'schlagwerk'] as const) {
      expect(stueck[stimme]).toHaveLength(stueck.akkorde.length);
      for (const takt of stueck[stimme]) expect(takt.split(' ').reduce((s, n) => s + Number(n.split(':')[1]), 0), takt).toBe(stueck.takt);
    }
  });

  test('zu zweit kommen sich die Tastenhälften nicht in die Quere', () => {
    for (const taste of Object.keys(belegung.links)) expect(taste in belegung.rechts).toBe(false);
  });

  test('steht auf der Auswahlseite', () => {
    expect(spiele.map((s) => s.id)).toContain('hatschi');
  });
});
