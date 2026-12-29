import { describe, expect, it } from 'vitest';
import buehne from '../daten/buehne.json';
import finger from '../daten/finger.json';
import schrift from '../daten/schrift.json';
import tastatur from '../daten/tastatur.json';
import werte from '../daten/werte.json';
import { kappenZu } from '../src/darstellung/tastenlage';
import { textbreite, umbrich } from '../../gemeinsam/schrift/schrift';
import texte from '../daten/texte.json';
import { breite } from '../src/darstellung/tippschrift';
import { absaetze, brieftext } from '../src/uebung/brief';
import { gelernt, laute, lektion, lektionen, tippbar, woerter, zeichenBis } from '../src/uebung/lektionen';
import { beliebte } from '../src/uebung/Schnell';
import { sturmwoerter } from '../src/uebung/Sturm';
import { folgenblock, vorrat } from '../src/uebung/Woerter';
import { gross, klein } from '../src/uebung/zeichen';

const glyphen = schrift.zeichen as Record<string, string[]>;
const kappen = tastatur.reihen.flatMap((r) => r.tasten.map((t) => (typeof t === 'string' ? t : String(t[0]))));

describe('Lektionen', () => {
  it('führen die Tasten in der vereinbarten Reihenfolge ein', () => {
    expect(lektionen.map((l) => l.neu.join(' '))).toEqual([
      'f j d k', 's l a ö', 'e i', 'r u', 'g h', 't z', 'w o q p ü', 'y x c v m', 'b n ä ß', '. ,   umschalt',
    ]);
    expect(lektionen.map((l) => l.nr)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });

  it('decken das ganze Alphabet ab', () => {
    expect(tippbar('abcdefghijklmnopqrstuvwxyzäöüß,.', gelernt(10))).toBe(true);
    expect(new Set(gelernt(10)).size).toBe(gelernt(10).length);
  });
});

describe.each(lektionen.map((l) => l.nr))('Wörter der Lektion %i', (nr) => {
  const alle = vorrat(nr).map((e) => e.text);

  it('verwenden nur gelernte Buchstaben', () => {
    expect(alle.filter((w) => !tippbar(w, zeichenBis(nr)))).toEqual([]);
  });

  it('kommen nicht doppelt vor und üben jede neue Taste', () => {
    expect(new Set(alle).size).toBe(alle.length);
    for (const z of lektion(nr).neu.filter((t) => t !== 'umschalt')) {
      expect(alle.filter((w) => klein(w).includes(z)).length, z).toBeGreaterThanOrEqual(z === ',' ? 4 : 3);
    }
  });

  it('sind genug, auch für den Salatregen', () => {
    if (nr >= 4) expect(woerter(nr).length).toBeGreaterThanOrEqual(25);
    const fuerRegen = alle.filter((w) => !w.includes(' ') && w.length <= werte.regen.hoechstensZeichen);
    expect(fuerRegen.length).toBeGreaterThanOrEqual(werte.regen.blaetter);
  });

  it('haben zu jeder geübten Folge passende Wörter', () => {
    for (const f of lektion(nr).folgen) {
      expect(tippbar(f, zeichenBis(nr))).toBe(true);
      expect(woerter(nr).filter((w) => klein(w).includes(f) && !w.includes(' ')).length, f).toBeGreaterThanOrEqual(3);
    }
  });
});

it('Fantasielaute gibt es nur am Anfang, und jeder hat eine Übersetzung', () => {
  expect(laute(1).length).toBeGreaterThanOrEqual(10);
  for (let nr = 4; nr <= 10; nr++) expect(laute(nr)).toEqual([]);
  for (let nr = 1; nr <= 3; nr++) for (const l of laute(nr)) expect(l.heisst.length).toBeGreaterThan(3);
});

it('häufige Folgen werden ab Lektion 8 geübt', () => {
  for (const l of lektionen) expect(l.folgen.length > 0).toBe(l.nr >= 8);
  expect([...lektion(10).folgen].sort()).toEqual(['ch', 'ein', 'en', 'er', 'sch']);
});

it('Schnellschreiben hat ab seiner Lektion genug Wörter', () => {
  expect(beliebte(werte.schnell.abLektion).length).toBeGreaterThan(werte.schnell.anzahl);
  expect(beliebte(10).length).toBeGreaterThan(40);
});

it('das Leerzeichen kommt erst dran, wenn es geübt wird', () => {
  const ab = lektionen.find((l) => l.neu.includes(' '))!.nr;
  for (const { nr } of lektionen) {
    const texte = [...vorrat(nr), ...folgenblock(nr, {}, () => 0)].map((e) => e.text);
    expect(texte.some((w) => w.includes(' ')), String(nr)).toBe(nr >= ab);
  }
});

it('jedes Wort im Salatsturm hat auf einem Blatt Platz', () => {
  const platz = Math.max(...buehne.blatt.breiten) - buehne.blatt.rand;
  for (const w of sturmwoerter(10)) expect(breite([...w].map(gross).join('')) * 2, w).toBeLessThanOrEqual(platz);
});

describe('Platz für die Texte', () => {
  it('jeder Tipp zu einer Lektion passt in zwei Zeilen', () => {
    for (const l of lektionen) {
      const zeilen = umbrich(l.tipp, 194);
      expect(zeilen.length, l.tipp).toBeLessThanOrEqual(2);
      for (const z of zeilen) expect(textbreite(z), z).toBeLessThanOrEqual(194);
    }
  });

  it('die Überschriften passen auf die Ergebnistafel, die Hinweise zwischen Punkte und Halm', () => {
    for (const [name, text] of Object.entries(texte)) {
      if (typeof text !== 'string') continue;
      if (name.startsWith('ergebnis_')) expect(textbreite(text), text).toBeLessThanOrEqual(190);
      if (/^(regen_(start|wahl|los|frueh|muffin|ende)|sturm_)/.test(name)) expect(textbreite(text), text).toBeLessThanOrEqual(166);
    }
  });

  it('die Übersetzung eines Lauts passt unter das Wort', () => {
    for (let nr = 1; nr <= 3; nr++) for (const l of laute(nr)) expect(textbreite(`${l.laut}: ${l.heisst}`), l.heisst).toBeLessThanOrEqual(300);
  });
});

describe('Brief', () => {
  it('ist lang genug und mit den gelernten Tasten tippbar', () => {
    expect(brieftext.length).toBeGreaterThanOrEqual(300);
    expect(brieftext.length).toBeLessThanOrEqual(450);
    expect(tippbar(brieftext, zeichenBis(10))).toBe(true);
    for (const a of absaetze) expect(a).toBe(a.trim());
  });

  it('braucht jede gelernte Taste', () => {
    for (const z of zeichenBis(10)) expect(klein(brieftext).includes(z), z).toBe(true);
  });
});

describe('Schrift und Tastatur', () => {
  it('kennen jedes Zeichen in Groß und Klein', () => {
    for (const z of [...zeichenBis(10), ...zeichenBis(10).map(gross), ' ']) {
      expect(glyphen[z], z).toHaveLength(schrift.hoehe);
      expect(new Set(glyphen[z].map((r) => r.length)).size).toBe(1);
    }
  });

  it('zeichnen Groß- und Kleinbuchstaben verschieden', () => {
    const bilder = [...zeichenBis(10), ...zeichenBis(10).map(gross).filter((z) => z !== klein(z))].map((z) => glyphen[z].join('/'));
    expect(new Set(bilder).size).toBe(bilder.length);
  });

  it('haben für jede gelernte Taste eine Kappe und einen Finger', () => {
    const mitFinger = [...finger.links, ...finger.rechts].join('');
    for (const t of gelernt(10)) expect(kappen, t).toContain(kappenZu(t)[0]);
    for (const z of zeichenBis(10)) expect(mitFinger.split(z).length, z).toBe(2);
  });

  it('jede Reihe ist gleich breit', () => {
    const breite = (r: (typeof tastatur.reihen)[number]): number => r.tasten.reduce((s: number, t) => s + (typeof t === 'string' ? 1 : Number(t[1])), r.x);
    expect(tastatur.reihen.slice(0, 4).map(breite)).toEqual([15, 15, 15, 15]);
  });
});
