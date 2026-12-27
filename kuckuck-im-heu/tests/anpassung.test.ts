import { describe, expect, test } from 'vitest';
import regeln from '../daten/regeln.json';
import { Buchstaben } from '../src/regeln/Buchstaben';
import { gewichte, ziehe } from '../src/regeln/gewichtung';
import { leererStand, liesStand, vereine } from '../src/regeln/statistik';
import { dauer, passeAn, tempo } from '../src/regeln/tempo';
import type { Taste } from '../src/regeln/typen';
import { LINKS, spiele, stufe, wuerfel } from './hilfen';

const TASTEN = LINKS.tasten;

describe('Tempo', () => {
  test('Treffer machen schneller, Fehler langsamer, ein Fehler wiegt mehr als ein Treffer', () => {
    expect(passeAn(1, 'treffer', 1500)).toBeGreaterThan(1);
    expect(passeAn(1, 'treffer', 400)).toBeGreaterThan(passeAn(1, 'treffer', 1500));
    expect(passeAn(passeAn(1, 'treffer', 400), 'verpasst')).toBeLessThan(1);
    expect(passeAn(1, 'daneben')).toBeLessThan(1);
  });

  test('bleibt in seinen Grenzen', () => {
    let hoch = 1;
    let tief = 1;
    for (let i = 0; i < 200; i++) {
      hoch = passeAn(hoch, 'treffer', 300);
      tief = passeAn(tief, 'verpasst');
    }
    expect(hoch).toBe(regeln.tempo.groesstes);
    expect(tief).toBe(regeln.tempo.kleinstes);
    expect(dauer(2000, 100, 700)).toBe(700);
  });

  test('steigt innerhalb der Runde', () => {
    expect(tempo(1, 60000, 1)).toBeGreaterThan(tempo(1, 30000, 1));
    expect(tempo(1, 30000, 1)).toBeGreaterThan(tempo(1, 0, 1));
  });

  test('wer flott ist, bekommt mehr zu tun als wer sich Zeit lässt', () => {
    const flott = spiele('mit', { reaktionMs: () => 450 }).ereignisse.length;
    const gemuetlich = spiele('mit', { reaktionMs: () => 1500 }).ereignisse.length;
    expect(flott).toBeGreaterThan(gemuetlich * 1.4);
  });
});

describe('Gewichtung', () => {
  const stand = leererStand(TASTEN);
  for (const t of TASTEN) stand[t] = { treffer: 10, fehler: 0, ms: 7000 };

  test('gleich gute Tasten kommen gleich oft', () => {
    expect(new Set(Object.values(gewichte(stand))).size).toBe(1);
  });

  test('langsame und verfehlte Tasten wiegen mehr, aber nicht endlos', () => {
    const g = gewichte({ ...stand, Q: { treffer: 10, fehler: 0, ms: 14000 }, R: { treffer: 4, fehler: 6, ms: 2800 }, A: { treffer: 0, fehler: 500, ms: 0 } });
    expect(g.Q).toBeGreaterThan(g.S);
    expect(g.R).toBeGreaterThan(g.S);
    expect(g.A).toBeGreaterThan(g.R);
    for (const w of Object.values(g)) expect(w).toBeLessThanOrEqual(regeln.gewichtung.hoechstens);
    expect(g.S).toBeGreaterThan(0);
  });

  test('ein einziger Patzer zählt weniger als viele', () => {
    const einer = gewichte({ ...stand, Q: { treffer: 0, fehler: 1, ms: 0 } }).Q;
    const viele = gewichte({ ...stand, Q: { treffer: 0, fehler: 8, ms: 0 } }).Q;
    expect(einer).toBeLessThan(viele);
  });

  test('gezogen wird im Verhältnis der Gewichte', () => {
    const zufall = wuerfel(5);
    const gewicht = { ...gewichte(stand), Q: 3, W: 1 } as Record<Taste, number>;
    let q = 0;
    for (let i = 0; i < 4000; i++) if (ziehe(['Q', 'W'], gewicht, zufall) === 'Q') q++;
    expect(q / 4000).toBeGreaterThan(0.7);
    expect(q / 4000).toBeLessThan(0.8);
  });

  test('in der Runde kommt die schwache Taste öfter dran', () => {
    const zaehle = (langsam: boolean): number => {
      let q = 0;
      for (let saat = 1; saat <= 20; saat++) {
        const { runde } = spiele('mit', { reaktionMs: (g) => (langsam && g.taste === 'Q' ? 1600 : 600) }, saat);
        q += runde.stand.Q.treffer / TASTEN.reduce((s, t) => s + runde.stand[t].treffer, 0);
      }
      return q / 20;
    };
    expect(zaehle(true)).toBeGreaterThan(zaehle(false) * 1.15);
  });

  test('Vorwissen verblasst, kaputte Stände schaden nicht', () => {
    expect(vereine(stand, stand, 0.5).Q).toEqual({ treffer: 15, fehler: 0, ms: 10500 });
    const gelesen = liesStand({ Q: { treffer: 'x', fehler: -3, ms: 5 }, W: null, Z: 1 }, TASTEN);
    expect(gelesen.Q).toEqual({ treffer: 0, fehler: 0, ms: 5 });
    expect(liesStand(undefined, TASTEN)).toEqual(leererStand(TASTEN));
  });
});

describe('Buchstaben', () => {
  test('in Stufe 1 und 3 bleiben sie immer stehen', () => {
    for (const id of ['mit', 'zuzweit']) {
      const b = new Buchstaben(stufe(id), TASTEN, wuerfel(1));
      expect(TASTEN.every((t) => b.sichtbar(t, 59999))).toBe(true);
    }
  });

  test('in Stufe 2 verschwindet einer nach dem anderen und kommt auf Abruf kurz wieder', () => {
    const b = new Buchstaben(stufe('ohne'), TASTEN, wuerfel(1));
    const sichtbar = (zeit: number): number => TASTEN.filter((t) => b.sichtbar(t, zeit)).length;
    expect(sichtbar(0)).toBe(7);
    expect(sichtbar(15000)).toBeLessThan(6);
    expect(sichtbar(15000)).toBeGreaterThan(1);
    expect(sichtbar(30000)).toBe(0);
    b.zeige('E', 30000);
    expect(b.sichtbar('E', 30500)).toBe(true);
    expect(sichtbar(30500)).toBe(1);
    expect(sichtbar(30000 + regeln.buchstabeZurueckMs)).toBe(0);
  });
});
