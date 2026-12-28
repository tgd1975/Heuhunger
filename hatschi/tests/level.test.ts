import { describe, expect, test } from 'vitest';
import hinweise from '../daten/hinweise.json';
import { LEVEL } from '../src/leveldaten';
import { Karte } from '../src/welt/Karte';
import type { Ereignis, Eingaben, Leveldaten, Wer } from '../src/welt/typen';
import { BREIT, FELD, HOCH, WERTE } from '../src/welt/werte';
import { zufallAus } from '../../gemeinsam/zufall';
import { druck, neueWelt, tipp } from './hilfen';
import { Testspieler } from './Testspieler';

const BESETZUNG: Wer[][] = [['muffin'], ['brownie'], ['muffin', 'brownie']];
const SAATEN = [1, 2, 3, 4];
/** Der Testspieler ist kein Meister: Von sechs Versuchen müssen vier gelingen. Neu anfangen darf ja jeder. */
const VERSUCHE = [1, 2, 3, 4, 5, 6];
const GENUG = 4;

/** Spielt ein Level zu Ende, höchstens zwei Minuten. */
function spiele(level: Leveldaten, wer: Wer[], saat: number): { phase: string; ereignisse: Ereignis[] } {
  const welt = neueWelt(level, wer, saat);
  const spieler = wer.map((w) => [w, new Testspieler(welt, w)] as const);
  const ereignisse: Ereignis[] = [];
  while (welt.zeit < 120 * 60 && welt.ablauf.phase !== 'geschafft' && welt.ablauf.phase !== 'gescheitert') {
    welt.schritt(Object.fromEntries(spieler.map(([w, s]) => [w, s.druecke()])));
    ereignisse.push(...welt.nimmEreignisse());
  }
  return { phase: welt.ablauf.phase, ereignisse };
}

describe.each(LEVEL.map((l, i) => [i + 1, l] as const))('Level %i', (nr, level) => {
  test('die Karte stimmt', () => {
    const { karte, stroemung } = level;
    expect([karte.length, stroemung.length]).toEqual([22, 22]);
    for (const reihe of [...karte, ...stroemung]) expect(reihe).toHaveLength(40);
    expect(karte.join('')).toMatch(/^[#=%.~MBlhfskKOFL]+$/);
    expect(stroemung.join('')).toMatch(/^[.<>^vouw{}]+$/);
    for (const z of 'MB') expect(karte.join('').split(z)).toHaveLength(2);
    for (const reihe of karte.slice(1, 21)) expect(reihe[0] + reihe[39]).toBe('##');
    // Wo man unten hinausfällt, muss man oben hereinkommen.
    expect([...karte[21]].map((c) => c === '.')).toEqual([...karte[0]].map((c) => c === '.'));
  });

  test('Lurche, Leckerli und Startplätze haben Boden unter sich', () => {
    const k = new Karte(level);
    for (const o of k.orte('MBlhsKOFL')) expect(k.traegt(Math.floor(o.x / FELD), o.y / FELD), JSON.stringify(o)).toBe(true);
  });

  test('am Anfang bleiben ein paar Sekunden zum Schauen', () => {
    for (let saat = 1; saat <= 12; saat++) {
      const welt = neueWelt(level, ['muffin', 'brownie'], saat);
      while (welt.figuren.every((f) => f.zustand === 'frei') && welt.zeit < 1200) welt.schritt({});
      expect(welt.zeit, `Saat ${saat}`).toBeGreaterThan(4 * 60);
    }
  });

  test('hat Hinweise fürs erste Mal', () => expect(level.id in hinweise.level).toBe(true));

  test.each(BESETZUNG.map((b) => [b.join(' und '), b] as const))('zu schaffen mit %s', (_, wer) => {
    const phasen = VERSUCHE.map((saat) => spiele(level, wer, saat).phase);
    expect(phasen.filter((p) => p === 'geschafft').length, phasen.join()).toBeGreaterThanOrEqual(GENUG);
    // Verlieren darf er, aber nie so festsitzen, dass gar nichts mehr weitergeht.
    expect(phasen).not.toContain('spielt');
  });

  test('bei wildem Drücken verlässt niemand das Bild, und nichts geht kaputt', () => {
    for (const saat of SAATEN) {
      const welt = neueWelt(level, ['muffin', 'brownie'], saat);
      const z = zufallAus(saat * 77 + nr);
      let e: Eingaben = {};
      for (let i = 0; i < 3000 && welt.ablauf.phase !== 'gescheitert'; i++) {
        if (i % 9 === 0) {
          e = Object.fromEntries((['muffin', 'brownie'] as const).map((w) => {
            const tasten = (['links', 'rechts', 'runter', 'sprung', 'niesen'] as const).filter((_, n) => z() < [0.35, 0.35, 0.2, 0.5, 0.4][n]);
            return [w, tipp(...tasten)];
          }));
        } else if (i % 9 === 1) e = Object.fromEntries(Object.entries(e).map(([w, x]) => [w, { ...x, neu: druck().neu }]));
        welt.schritt(e);
        const { figuren, gegner, bad, beute } = welt;
        for (const k of [...figuren, ...gegner, ...beute.fliegende, ...beute.futter]) {
          expect(k.x > FELD && k.x < BREIT - FELD && k.y >= ('zustand' in k && k.zustand === 'huelle' ? -16 : -1) && k.y - k.hoehe <= HOCH + 1, `${k.constructor.name} ${k.x} ${k.y}`).toBe(true);
        }
        for (const f of figuren) if (f.zustand === 'frei') expect(welt.karte.verbaut(f.x, f.y - 0.1, f.halb - 0.5, f.hoehe - 0.5), `${f.wer} ${f.x} ${f.y}`).toBe(false);
        for (const b of bad.blasen) expect(b.x >= FELD && b.x <= BREIT - FELD && b.y >= -b.r - 1 && b.y <= HOCH + b.r + 1, `Blase ${b.x} ${b.y}`).toBe(true);
      }
    }
  });
});

test('gleiche Saat und gleiche Eingaben ergeben genau dasselbe Spiel', () => {
  const laeufe = [0, 1].map(() => JSON.stringify(spiele(LEVEL[2], ['muffin', 'brownie'], 9).ereignisse));
  expect(laeufe[0]).toBe(laeufe[1]);
});

test('aus der Wanne kommt man nur auf einer Blase', () => {
  const k = new Karte(LEVEL[1]);
  const rand = 13 * FELD;
  const boden = k.start('brownie').y;
  // Brownie springt knapp sieben Felder hoch, der Rand liegt acht über dem Boden.
  expect(boden - rand).toBeGreaterThan(7 * FELD);
  expect(spiele(LEVEL[1], ['muffin'], 1).ereignisse.some((e) => e.art === 'hupft')).toBe(true);
});

test('im dritten Level sammeln sich Blasen von überall an einer Stelle', () => {
  const welt = neueWelt(LEVEL[2], ['muffin']);
  const f = welt.figuren[0];
  const stellen = [[30, 168], [30, 128], [40, 48], [290, 128], [280, 48], [250, 88]];
  for (const [x, y] of stellen) {
    Object.assign(f, { x, y, niespause: 0 });
    welt.bad.niese(f);
  }
  welt.gegner.length = 0;
  welt.gegner.push(...neueWelt(LEVEL[2], ['muffin']).gegner.slice(0, 1));
  Object.assign(f, { zustand: 'draussen' });
  for (const b of welt.bad.blasen) for (let i = 0; i < WERTE.gefangen.zeit * 0.75; i++) b.bewege(welt.karte);
  for (const b of welt.bad.blasen) expect(Math.abs(b.x - BREIT / 2), `Blase ${b.nr}`).toBeLessThan(30);
});

test('Level mit einem Loch im Boden, dort stehen die Hinweise oben', () => {
  const offen = LEVEL.flatMap((l, i) => (new Karte(l).bodenOffen ? [i + 1] : []));
  expect(offen).toEqual([2, 3, 4, 6, 12, 14, 19]);
});
