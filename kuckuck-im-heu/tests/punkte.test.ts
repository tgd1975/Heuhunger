import { describe, expect, test } from 'vitest';
import regeln from '../daten/regeln.json';
import { note, werteAus } from '../src/regeln/auswertung';
import { fehlgriffabzug, serienbonus, trefferpunkte } from '../src/regeln/punkte';
import { lobart, type Lob } from '../src/regeln/spruch';
import { ALLE_SAETZE, neueRunde, SCHRITT, spiele } from './hilfen';

const P = regeln.punkte;

describe('Punkte', () => {
  test('schnell gibt mehr als langsam, langsam gibt trotzdem etwas', () => {
    expect(trefferpunkte(200, 1)).toBe(P.hoechstens);
    expect(trefferpunkte(900, 1)).toBeLessThan(P.hoechstens);
    expect(trefferpunkte(1500, 1)).toBeLessThan(trefferpunkte(900, 1));
    expect(trefferpunkte(9000, 1)).toBe(P.mindestens);
  });

  test('die Serie bringt einen Zuschlag mit Deckel', () => {
    expect(serienbonus(P.serieJe - 1)).toBe(0);
    expect(serienbonus(P.serieJe)).toBe(P.serieBonus);
    expect(serienbonus(1000)).toBe(P.serieHoechstens);
    expect(trefferpunkte(200, 1, true)).toBe(P.hoechstens + P.zuZweit);
  });

  test('ein Fehlgriff tut kaum weh, viele hintereinander schon, und unter null geht es nie', () => {
    expect(fehlgriffabzug(1)).toBeLessThan(P.mindestens);
    expect(fehlgriffabzug(3)).toBeGreaterThan(fehlgriffabzug(1));
    expect(fehlgriffabzug(100)).toBe(P.fehlgriffHoechstens);
    const runde = neueRunde('mit');
    for (let i = 0; i < 20; i++) runde.druecke('Q');
    expect(runde.punkte).toBe(0);
  });

  test.each(ALLE_SAETZE)('%s: wildes Drücken aller Tasten bringt fast nichts', (_name, satz) => {
    for (let saat = 1; saat <= 5; saat++) {
      const runde = neueRunde('mit', saat, satz);
      let schritt = 0;
      // Zehn Tasten in der Sekunde, reihum.
      while (!runde.vorbei) {
        runde.schritt(SCHRITT);
        if (++schritt % 6 === 0) runde.druecke(satz.tasten[(schritt / 6) % satz.tasten.length]);
      }
      const gemuetlich = spiele('mit', { reaktionMs: () => 1500 }, saat, satz).runde.punkte;
      expect(runde.punkte, `Saat ${saat}`).toBeLessThan(gemuetlich / 5);
    }
  });

  test('die Summe der Ereignisse ergibt die Punkte der Runde', () => {
    const { runde, ereignisse } = spiele('zuzweit', { reaktionMs: () => 600, fuettertRoboter: true, verwechselt: (g) => (g.taste === 'E' ? 'W' : undefined) }, 4);
    const summe = ereignisse.reduce((s, e) => s + ('punkte' in e ? e.punkte : 'abzug' in e ? -e.abzug : 0), 0);
    expect(runde.gesaugt).toBeGreaterThan(0);
    expect(summe).toBe(runde.punkte);
  });
});

describe('Auswertung', () => {
  test('Noten je Taste', () => {
    expect(note({ treffer: 0, fehler: 0, ms: 0 })).toBe('offen');
    expect(note({ treffer: 5, fehler: 0, ms: 3500 })).toBe('flott');
    expect(note({ treffer: 5, fehler: 0, ms: 6500 })).toBe('gehtso');
    expect(note({ treffer: 5, fehler: 0, ms: 10000 })).toBe('ueben');
    expect(note({ treffer: 1, fehler: 3, ms: 500 })).toBe('ueben');
    expect(note({ treffer: 0, fehler: 1, ms: 0 })).toBe('ueben');
  });

  test('verwechselte Tasten drücken die Quote und die Note der richtigen Taste', () => {
    const { runde } = spiele('mit', { reaktionMs: () => 600, verwechselt: (g) => (g.taste === 'E' ? 'R' : undefined) }, 3);
    const e = werteAus(runde);
    expect(e.daneben).toBeGreaterThan(0);
    expect(e.quote).toBeLessThan(1);
    expect(e.noten.E).toBe('ueben');
    expect(e.noten.A).toBe('flott');
  });

  test('der Spruch passt zur Runde', () => {
    const e = werteAus(spiele('mit', { reaktionMs: () => 600 }).runde);
    const faelle: [Partial<typeof e>, boolean, Lob][] = [
      [{ treffer: 0 }, false, 'niemand'],
      [{ gesaugt: 3 }, true, 'roboter'],
      [{ daneben: 99 }, true, 'daneben'],
      [{}, true, 'rekord'],
      [{ verpasst: 99 }, false, 'verpasst'],
      [{}, false, 'top'],
      [{ quote: 0.75 }, false, 'gut'],
      [{ quote: 0.4 }, false, 'gemuetlich'],
    ];
    for (const [anders, rekord, lob] of faelle) expect(lobart({ ...e, ...anders }, rekord)).toBe(lob);
  });
});
