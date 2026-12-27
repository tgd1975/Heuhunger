import { describe, expect, test } from 'vitest';
import belegung from '../../heuhunger/daten/belegung.json';
import regeln from '../daten/regeln.json';
import { LEERTASTE, SAETZE, Satz } from '../src/regeln/Satz';
import { ALLE_SAETZE, bis, neueRunde, spiele } from './hilfen';

const codes = (satz: Satz): string[] => satz.tasten.map((t) => satz.angaben[t].code).sort();

describe('Tasten wie in Heuhunger', () => {
  test('links: alles, was links auf der Tastatur liegt', () => {
    expect(codes(new Satz('links'))).toEqual(Object.keys(belegung.zuZweit.tastenLinks).sort());
  });

  test('pfeile: laufen mit rechts, der Rest mit links, dazu auf Wunsch der Sprung', () => {
    expect(codes(new Satz('pfeile', true))).toEqual(['ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'KeyE', 'KeyQ', 'KeyR', 'Space']);
    for (const c of codes(new Satz('pfeile', true))) expect(belegung.tastatur).toHaveProperty(c);
  });

  test('rechts: genau die rechte Seite zu zweit', () => {
    expect(codes(new Satz('rechts'))).toEqual(Object.keys(belegung.zuZweit.tastenRechts).sort());
  });
});

describe.each(ALLE_SAETZE)('%s', (_name, satz) => {
  test('Tasten liegen nicht übereinander und im Bild', () => {
    const orte = satz.tasten.map((t) => satz.angaben[t].ort);
    orte.forEach(([x, y], i) => {
      expect(x).toBeGreaterThanOrEqual(30);
      expect(x).toBeLessThanOrEqual(290);
      for (const [x2, y2] of orte.slice(i + 1)) expect(Math.abs(x - x2) >= 54 || Math.abs(y - y2) >= 50).toBe(true);
    });
  });

  test('Nachbarn gelten in beide Richtungen, und jede Taste findet sich über ihren Code', () => {
    for (const t of satz.tasten) {
      for (const n of satz.nachbarn(t)) expect(satz.nachbarn(n)).toContain(t);
      expect(satz.zuCode(satz.angaben[t].code)).toBe(t);
    }
  });

  test('neben einer gehaltenen Taste kommt nur dran, was ein anderer Finger drückt', () => {
    const hand = (t: string): string => (satz.id !== 'links' && satz.angaben[t].code.startsWith('Arrow') ? 'rechts' : 'links');
    for (const t of satz.haltbar) {
      for (const d of satz.neben(t)) {
        expect(satz.tasten).toContain(d);
        expect([hand(d), satz.angaben[d].finger], `${d} neben ${t}`).not.toEqual([hand(t), satz.angaben[t].finger]);
      }
    }
  });

  test('alle Tasten kommen dran', () => {
    const { runde } = spiele('mit', { reaktionMs: () => 500 }, 3, satz);
    for (const t of satz.tasten) expect(runde.stand[t].treffer, t).toBeGreaterThan(0);
  });
});

test('Sätze mit demselben Heuhaufen haben die Löcher an denselben Stellen', () => {
  const orte = (id: string): unknown => new Satz(id).tasten.map((t) => new Satz(id).angaben[t].ort);
  expect(new Satz('pfeile').heu).toBe(new Satz('rechts').heu);
  expect(orte('pfeile')).toEqual(orte('rechts'));
});

describe('Leertaste', () => {
  test('gibt es nur, wo man mit ihr springt', () => {
    expect(SAETZE.filter((id) => Satz.kannLeertaste(id))).toEqual(['links', 'pfeile']);
    expect(new Satz('rechts', true).tasten).not.toContain(LEERTASTE);
    expect(new Satz('rechts', true).mitLeertaste).toBe(false);
    expect(new Satz('links').tasten).not.toContain(LEERTASTE);
  });
});

describe('Kennung für den Spielstand', () => {
  test('der erste Satz ohne Leertaste behält seine alten Namen', () => {
    expect(new Satz('links').kennung('mit')).toBe('mit');
  });

  test('sonst hat jede Kombination eine eigene', () => {
    const alle = ALLE_SAETZE.flatMap(([, s]) => ['mit', 'ohne', 'zuzweit'].map((stufe) => s.kennung(stufe)));
    expect(new Set(alle).size).toBe(15);
    expect(alle).toContain('pfeile+leer/zuzweit');
  });
});

describe('Umschalttaste und die Einrastfunktion', () => {
  const satz = new Satz('rechts');

  test.each(['mit', 'ohne', 'zuzweit'])('Stufe %s: nie zweimal ohne andere Taste dazwischen, nie öfter als dreimal knapp hintereinander', (id) => {
    for (let saat = 1; saat <= 30; saat++) {
      // Umschalt ist hier die schwächste Taste, käme also am liebsten dauernd.
      const { ereignisse } = spiele(id, { reaktionMs: (g) => (g.taste === 'UMSCHALT' ? 1800 : 450) }, saat, satz);
      const gedrueckt = ereignisse.flatMap((e) => (e.art === 'treffer' ? [e.gast.taste] : []));
      gedrueckt.forEach((t, i) => t === 'UMSCHALT' && expect(gedrueckt[i + 1]).not.toBe('UMSCHALT'));
      const gaeste = ereignisse.flatMap((e) => (e.art === 'auftauchen' ? [e.gast.taste] : []));
      for (let i = 0; i + regeln.einrasten.fenster <= gaeste.length; i++) {
        const knapp = gaeste.slice(i, i + regeln.einrasten.fenster).filter((t) => t === 'UMSCHALT');
        expect(knapp.length).toBeLessThanOrEqual(regeln.einrasten.hoechstens);
      }
    }
  });

  test('ein verpasster Gast dazwischen zählt nicht, erst ein echter Tastendruck', () => {
    const runde = neueRunde('mit', 5, satz);
    bis(runde, () => runde.gaeste.some((g) => g.taste === 'UMSCHALT'));
    runde.druecke('UMSCHALT');
    const { nr } = runde.gaeste.find((g) => g.taste === 'UMSCHALT')!;
    for (let i = 0; i < 1000 && !runde.vorbei; i++) {
      runde.schritt(50);
      expect(runde.gaeste.some((g) => g.taste === 'UMSCHALT' && g.nr > nr)).toBe(false);
    }
  });
});
