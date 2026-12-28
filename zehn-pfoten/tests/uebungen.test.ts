import { describe, expect, it } from 'vitest';
import werte from '../daten/werte.json';
import { Finden } from '../src/uebung/Finden';
import { lektion, lektionen, tippbar, zeichenBis } from '../src/uebung/lektionen';
import { Schnell } from '../src/uebung/Schnell';
import type { Tastenwerte } from '../src/uebung/tastenwerte';
import { Tippzeile } from '../src/uebung/Tippzeile';
import { folgenblock, Woerter } from '../src/uebung/Woerter';
import { fortschritte, merkeWort, type Wortzeiten } from '../src/uebung/wortzeiten';
import { tempo } from '../src/uebung/Wortfolge';
import { klein } from '../src/uebung/zeichen';
import { Uhr, zufallsfolge } from './hilfen';

describe('Falsche Tasten', () => {
  it('löschen nichts, der Buchstabe wartet', () => {
    const tasten: Tastenwerte = {};
    const z = new Tippzeile('Heu', false, tasten, 0);
    expect(z.tippe('h', 500)).toBe('richtig');
    expect(z.tippe('x', 900)).toBe('falsch');
    expect(z.tippe('x', 1000)).toBe('falsch');
    expect(z.stelle).toBe(1);
    expect(z.tippe('e', 1500)).toBe('richtig');
    expect(z.tippe('u', 2000)).toBe('fertig');
    expect([z.fehler, z.gleich, z.dauer]).toEqual([2, 2, 2000]);
    expect(tasten.e.fehler).toBe(1);
    expect(tasten.x).toBeUndefined();
  });

  it('die Leertaste nach einem Wort ist kein Fehler, mitten im Wort schon', () => {
    const z = new Tippzeile('ach, du', false, {}, 0);
    expect(z.tippe(' ', 1)).toBe('egal');
    z.tippe('a', 2);
    expect(z.tippe(' ', 3)).toBe('falsch');
    for (const c of 'ch, ') z.tippe(c, 4);
    expect(z.tippe(' ', 5)).toBe('egal');
    expect(z.fehler).toBe(1);
  });

  it('groß steht alles da, solange die Umschalttaste nicht zählt', () => {
    expect(new Tippzeile('süßer Käse', false, {}, 0).anzeige).toBe('SÜßER KÄSE');
    expect(new Tippzeile('süßer Käse', true, {}, 0).anzeige).toBe('süßer Käse');
  });

  it('eine lange Pause zählt nur bis zur Grenze', () => {
    const z = new Tippzeile('da', false, {}, 0);
    z.tippe('d', 600000);
    expect(z.dauer).toBe(werte.tasten.pauseMs);
  });
});

describe('Finden', () => {
  it('zeigt neue Tasten zuerst sofort, dann immer später', () => {
    const uhr = new Uhr();
    const f = new Finden(1, {}, zufallsfolge(), 0);
    const warten: Record<string, number[]> = {};
    while (!f.fertig) {
      (warten[f.soll] ??= []).push(f.hinweisNach);
      f.tippe(f.soll, uhr.nach(800));
    }
    expect(Object.keys(warten).sort()).toEqual(['D', 'F', 'J', 'K']);
    for (const liste of Object.values(warten)) {
      expect(liste[0]).toBe(0);
      expect(liste).toEqual([...liste].sort((a, b) => a - b));
      expect(liste.at(-1)).toBe(werte.finden.hinweisMs.at(-1));
    }
  });

  it('hilft nach zwei falschen Tasten sofort', () => {
    const uhr = new Uhr();
    const f = new Finden(1, {}, zufallsfolge(), 0);
    for (let i = 0; i < 20; i++) f.tippe(f.soll, uhr.nach(500));
    expect(f.zeigtHinweis(uhr.jetzt + 100)).toBe(false);
    const soll = f.soll;
    expect(f.tippe('q', uhr.nach(50))).toBe('falsch');
    expect(f.zeigtHinweis(uhr.jetzt)).toBe(false);
    f.tippe('q', uhr.nach(50));
    expect(f.zeigtHinweis(uhr.jetzt)).toBe(true);
    expect(f.soll).toBe(soll);
  });

  it('mit Hinweis gefundene Tasten gelten nicht als schnell', () => {
    const tasten: Tastenwerte = {};
    const f = new Finden(1, tasten, zufallsfolge(), 0);
    f.tippe('f', 300);
    expect(tasten.f.ms).toBe(werte.tasten.mitHinweisMs);
  });

  it.each(lektionen.map((l) => l.nr))('Lektion %i fragt jede neue Taste oft genug und nur Gelerntes', (nr) => {
    const uhr = new Uhr();
    const f = new Finden(nr, {}, zufallsfolge(nr), 0);
    const gefragt: string[] = [];
    while (!f.fertig) {
      gefragt.push(f.soll);
      expect(['richtig', 'fertig']).toContain(f.tippe(f.soll, uhr.nach(700)));
    }
    expect(gefragt).toHaveLength(f.anzahl);
    expect(gefragt.filter((z) => !tippbar(z, zeichenBis(nr)))).toEqual([]);
    for (const t of lektion(nr).neu) {
      const male = t === 'umschalt' ? gefragt.filter((z) => z !== klein(z)) : gefragt.filter((z) => klein(z) === t);
      expect(male.length, t).toBeGreaterThanOrEqual(werte.finden.mindestensNeu);
    }
  });

  it('verlangt in der letzten Lektion Groß- und Kleinbuchstaben genau, davor nie', () => {
    const uhr = new Uhr();
    expect(new Finden(10, {}, zufallsfolge(), 0).tippe('x', 1)).toBe('richtig');
    const f = new Finden(11, {}, zufallsfolge(), 0);
    while (f.soll === klein(f.soll)) f.tippe(f.soll, uhr.nach(500));
    expect(f.tippe(klein(f.soll), uhr.nach(500))).toBe('falsch');
    expect(f.tippe(f.soll, uhr.nach(500))).toBe('richtig');
  });
});

describe('Wörter', () => {
  it('die zähesten kommen zum Schluss noch einmal', () => {
    const uhr = new Uhr();
    const zeiten: Wortzeiten = {};
    const w = new Woerter(5, {}, zeiten, zufallsfolge(), 0);
    const zaeh = w.eintrag!.text;
    const getippt: string[] = [];
    while (!w.fertig) {
      const text = w.eintrag!.text;
      const langsam = text === zaeh && !w.istWiederholung;
      getippt.push(text);
      for (const z of text) w.tippe(z, uhr.nach(langsam ? 3000 : 400));
    }
    expect(getippt).toHaveLength(w.anzahl);
    expect(getippt.lastIndexOf(zaeh)).toBeGreaterThanOrEqual(werte.woerter.anzahl);
    expect(zeiten[klein(zaeh)]).toEqual({ erst: 3000 * zaeh.length, jetzt: 400 * zaeh.length, best: 400 * zaeh.length });
    expect(fortschritte(zeiten, w.woerter, false, 4)[0].wort).toBe(zaeh);
  });

  it('ab Lektion 8 beginnt die Übung mit Buchstabenfolgen', () => {
    for (const nr of [8, 9, 10]) {
      const block = folgenblock(nr, {}, zufallsfolge(nr));
      expect(block.filter((e) => e.nurFolge)).toHaveLength(werte.woerter.folgenJeUebung);
      for (const e of block) expect(klein(e.text)).toContain(e.folge);
    }
    expect(folgenblock(7, {}, zufallsfolge())).toEqual([]);
  });

  it('eine reine Folge bekommt keine Wortzeit', () => {
    const uhr = new Uhr();
    const zeiten: Wortzeiten = {};
    const w = new Woerter(8, {}, zeiten, zufallsfolge(), 0);
    for (const z of w.eintrag!.text) w.tippe(z, uhr.nach(300));
    expect(w.nr).toBe(1);
    expect(zeiten).toEqual({});
  });
});

describe('Schnellschreiben', () => {
  it('bringt bekannte Wörter wieder und zählt Bestzeiten', () => {
    const uhr = new Uhr();
    const zeiten: Wortzeiten = {};
    const lauf = (ms: number, saat: number): Schnell => {
      const s = new Schnell(4, {}, zeiten, zufallsfolge(saat), uhr.jetzt);
      while (!s.fertig) for (const z of s.eintrag!.text) s.tippe(z, uhr.nach(ms));
      return s;
    };
    expect(lauf(600, 1).rekorde).toBe(0);
    expect(lauf(400, 2).rekorde).toBeGreaterThanOrEqual(werte.schnell.bekannte);
    expect(lauf(900, 3).rekorde).toBe(0);
  });

  it('mit Umschalttaste gibt es eigene Bestzeiten', () => {
    const zeiten: Wortzeiten = {};
    merkeWort(zeiten, 'Heu', false, 900);
    expect(merkeWort(zeiten, 'Heu', true, 1500)).toBe(false);
    expect(Object.keys(zeiten)).toEqual(['heu', 'Heu']);
  });
});

it('Anschläge pro Minute', () => {
  expect(tempo(60, 60000)).toBe(60);
  expect(tempo(10, 0)).toBe(0);
});
