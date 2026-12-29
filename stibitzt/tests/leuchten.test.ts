import { describe, expect, test } from 'vitest';
import leuchten from '../daten/arten/leuchten.json';
import beute from '../daten/beute.json';
import regeln from '../daten/regeln.json';
import bilder from '../../gemeinsam/daten/bilder.json';
import { werteAus } from '../src/regeln/auswertung';
import { Kriechweg } from '../src/regeln/Kriechweg';
import type { Leuchten } from '../src/regeln/Leuchten';
import { abstand } from '../src/regeln/rechnen';
import { Runde } from '../src/regeln/Runde';
import { lobart } from '../src/regeln/spruch';
import type { Ereignis, Ort } from '../src/regeln/typen';
import { ANFAENGER, GEUEBT, SCHRITT, Testhand, wuerfel } from './Testhand';

const R = leuchten.raum;
const [geduldig, eilig] = leuchten.geduldMs;

function neu(saat = 3, koennen = 0): { runde: Runde; griff: Leuchten } {
  const runde = new Runde('leuchten', wuerfel(saat), koennen);
  return { runde, griff: runde.griff as Leuchten };
}

const arten = (runde: Runde): Ereignis['art'][] => runde.nimmEreignisse().map((e) => e.art);

/** Die Lampe weit weg von Muffin, in die fernste Ecke. */
function finster(runde: Runde, griff: Leuchten): void {
  runde.bewege({ x: griff.muffin.x < 160 ? 318 : 2, y: griff.muffin.y < 90 ? 178 : 2 });
}

function warte(runde: Runde, ms: number): void {
  for (let t = 0; t < ms; t += 10) runde.schritt(10);
}

/** Die Lampe bleibt auf ihm, bis er beim nächsten Gemüse ist. */
function folge(runde: Runde, griff: Leuchten): void {
  const vorher = runde.stuecke;
  for (let t = 0; t < 20000 && runde.stuecke === vorher; t += 10) {
    runde.bewege(griff.muffin);
    runde.schritt(10);
  }
}

const imRaum = ({ x, y }: Ort): boolean => x >= R.links && x <= R.rechts && y >= R.oben && y <= R.unten;

describe('im Finstern', () => {
  test('Muffin bleibt sitzen, fiept genau einmal und erst nach neuem Licht wieder', () => {
    const { runde, griff } = neu();
    finster(runde, griff);
    const ort = { ...griff.muffin };
    warte(runde, geduldig - 10);
    expect(arten(runde)).toEqual([]);
    warte(runde, 20);
    expect(arten(runde)).toEqual(['fiept']);
    warte(runde, geduldig * 4);
    expect(arten(runde)).toEqual([]);
    expect(griff.muffin).toEqual(ort);

    runde.bewege(griff.muffin);
    warte(runde, 100);
    expect(abstand(griff.muffin, ort)).toBeGreaterThan(1);
    finster(runde, griff);
    warte(runde, geduldig + 20);
    expect(arten(runde)).toEqual(['fiept']);
  });

  test('das Fiepen ist Lärm und ein Fehlversuch: Die Serie reißt, die Trefferquote sinkt', () => {
    const { runde, griff } = neu();
    for (let i = 0; i < 3; i++) folge(runde, griff);
    expect(runde.serie).toBe(3);
    warte(runde, leuchten.schmausMs + 20);
    runde.nimmEreignisse();
    finster(runde, griff);
    warte(runde, geduldig + 20);
    expect(arten(runde)).toEqual(['fiept']);
    expect(runde).toMatchObject({ laerm: 1, gefiept: 1, geklirrt: 0, serie: 0, laengsteSerie: 3, vergeigt: 1 });
    expect(werteAus(runde).quote).toBeCloseTo(3 / 4);
  });

  test('beim Tragen bleibt das Fiepen Lärm ohne Fehlversuch', () => {
    const runde = new Runde('tragen', wuerfel(5));
    runde.gelungen({ x: 160, y: 99 }, 1000, 1);
    warte(runde, 17000);
    expect(runde).toMatchObject({ gefiept: 2, serie: 1, vergeigt: 0 });
    expect(werteAus(runde).quote).toBe(1);
  });

  test('je kniffliger, desto kürzer die Geduld', () => {
    const { runde, griff } = neu();
    runde.schwierigkeit = 1;
    finster(runde, griff);
    warte(runde, eilig - 10);
    expect(arten(runde)).toEqual([]);
    warte(runde, 20);
    expect(arten(runde)).toEqual(['fiept']);
  });

  test('nach dem Licht geht es fair weiter: erst suchen lassen, dann erst wieder fiepen', () => {
    const { runde, griff } = neu();
    runde.klirre({ x: 0, y: 0 });
    runde.klirre({ x: 0, y: 0 });
    finster(runde, griff);
    warte(runde, geduldig + 20);
    expect(arten(runde)).toEqual(['klirr', 'klirr', 'fiept', 'licht_an']);
    const ort = { ...griff.muffin };
    // Solange es hell ist, kriecht und fiept niemand, auch wenn die Maus auf ihm liegt.
    runde.bewege(griff.muffin);
    while (runde.licht > 0) runde.schritt(10);
    expect(griff.muffin).toEqual(ort);
    expect(arten(runde)).toEqual(['licht_aus']);
    expect(runde.laerm).toBe(0);
    finster(runde, griff);
    warte(runde, geduldig * 3);
    expect(arten(runde)).toEqual([]);
    runde.bewege(griff.muffin);
    warte(runde, 20);
    finster(runde, griff);
    warte(runde, geduldig + 20);
    expect(arten(runde)).toEqual(['fiept']);
  });

  test('nach der Pause zählt die Geduld von vorn', () => {
    const { runde, griff } = neu();
    finster(runde, griff);
    warte(runde, geduldig - 100);
    griff.unterbrich();
    warte(runde, geduldig - 100);
    expect(arten(runde)).toEqual([]);
  });
});

describe('der Weg', () => {
  test('im Licht kriecht er, frisst das Gemüse, und das nächste liegt weit weg', () => {
    for (let saat = 1; saat <= 20; saat++) {
      const { runde, griff } = neu(saat);
      let letztes: Ort = griff.ziel!;
      expect(abstand(letztes, griff.muffin)).toBeGreaterThanOrEqual(leuchten.abstandMin);
      for (let i = 0; i < 5; i++) {
        folge(runde, griff);
        expect(griff.ziel).toBeUndefined();
        expect(abstand(griff.muffin, letztes)).toBeLessThanOrEqual(leuchten.maulweit + 1);
        warte(runde, leuchten.schmausMs + 10);
        expect(abstand(griff.ziel!, letztes)).toBeGreaterThanOrEqual(leuchten.abstandMin);
        letztes = griff.ziel!;
      }
      expect(runde.stuecke).toBe(5);
    }
  });

  test('er bleibt immer im Spielfeld, auch in engen Kurven am Rand', () => {
    const F = regeln.feld;
    // Muffin ist 38 Pixel breit und im Kriechen 11 hoch, seine Mitte 5 Pixel über den Pfoten.
    expect(R.links - 19).toBeGreaterThanOrEqual(F.links);
    expect(R.rechts + 19).toBeLessThanOrEqual(F.rechts);
    expect(R.oben - 10).toBeGreaterThanOrEqual(F.oben);
    expect(R.unten + 5).toBeLessThanOrEqual(F.unten);
    for (let saat = 1; saat <= 200; saat++) {
      const zufall = wuerfel(saat);
      const rand = (): Ort => ({ x: zufall() < 0.5 ? R.links : R.rechts, y: R.oben + zufall() * (R.unten - R.oben) });
      const weg = new Kriechweg(rand(), rand(), 3, leuchten.bogen[1], R, zufall);
      expect(weg.punkte.every(imRaum)).toBe(true);
      for (let s = 0; s <= weg.laenge; s += 3) expect(imRaum(weg.punkt(s))).toBe(true);
    }
    for (const kann of [GEUEBT, ANFAENGER]) {
      const hand = new Testhand('leuchten', kann, 4, 1);
      const griff = hand.runde.griff as Leuchten;
      const schritt = hand.runde.schritt.bind(hand.runde);
      hand.runde.schritt = (ms) => {
        schritt(ms);
        expect(imRaum(griff.muffin)).toBe(true);
      };
      hand.spiele();
    }
  });

  test('er kriecht nicht gleichmäßig schnell', () => {
    const { runde, griff } = neu(7);
    const tempi: number[] = [];
    for (let i = 0; i < 100; i++) {
      const vorher = griff.s;
      runde.bewege(griff.muffin);
      runde.schritt(SCHRITT);
      tempi.push(((griff.s - vorher) * 1000) / SCHRITT);
    }
    expect(Math.min(...tempi)).toBeGreaterThan(0);
    expect(Math.max(...tempi) / Math.min(...tempi)).toBeGreaterThan(1.3);
  });

  test('der Weg schwingt zur Seite aus', () => {
    for (let saat = 1; saat <= 40; saat++) {
      const { weg } = neu(saat).griff;
      const [von, bis] = [weg.punkt(0), weg.punkt(weg.laenge)];
      const gerade = abstand(von, bis);
      const quer = (p: Ort): number => Math.abs((bis.x - von.x) * (p.y - von.y) - (bis.y - von.y) * (p.x - von.x)) / gerade;
      expect(Math.max(...weg.punkte.map(quer)), `Saat ${saat}`).toBeGreaterThan(6);
    }
  });

  test('kniffliger heißt schneller und ein kleinerer Lichtkreis', () => {
    const weit = (schwierigkeit: number): number => {
      const { runde, griff } = neu(9);
      runde.schwierigkeit = schwierigkeit;
      for (let i = 0; i < 60; i++) {
        runde.bewege(griff.muffin);
        runde.schritt(SCHRITT);
      }
      return griff.s;
    };
    expect(weit(1)).toBeGreaterThan(weit(0) * 1.6);
    const { runde, griff } = neu();
    expect(griff.halbmesser).toBe(leuchten.licht[0]);
    runde.schwierigkeit = 1;
    expect(griff.halbmesser).toBe(leuchten.licht[1]);
  });

  test('die ruhige Hand zählt nach Zeit, nicht nach Bildern', () => {
    // Erst eine Weile daneben, dann drauf. Ob die Weile in einem Schritt oder in hundert vergeht, ist gleich.
    const ruhe = (schritte: number): number => {
      const { runde, griff } = neu(2);
      finster(runde, griff);
      for (let i = 0; i < schritte; i++) runde.schritt(1000 / schritte);
      folge(runde, griff);
      return runde.ruhe[0];
    };
    expect(ruhe(1)).toBeCloseTo(ruhe(100), 5);
    expect(ruhe(1)).toBeLessThan(0.95);
  });

  test('wo die Maus beim Start steht, sitzt nicht gleich Muffin', () => {
    for (let saat = 1; saat <= 40; saat++) {
      const zeiger = { x: (saat * 37) % 320, y: (saat * 53) % 180 };
      const runde = new Runde('leuchten', wuerfel(saat), 0, zeiger);
      const griff = runde.griff as Leuchten;
      expect(griff.lampe).toEqual(zeiger);
      expect(abstand(griff.muffin, zeiger)).toBeGreaterThanOrEqual(leuchten.startAbstand);
    }
  });

  test('wer nah dranbleibt, hat die ruhigere Hand', () => {
    const ruhe = (daneben: number): number => {
      const { runde, griff } = neu(2);
      for (let t = 0; t < 30000 && !runde.stuecke; t += 10) {
        runde.bewege({ x: griff.muffin.x + daneben, y: griff.muffin.y });
        runde.schritt(10);
      }
      return runde.ruhe[0];
    };
    expect(ruhe(0)).toBeCloseTo(1);
    expect(ruhe(15)).toBeCloseTo(0.5, 1);
  });
});

test('klicken und drehen macht beim Leuchten nichts, auch keinen Lärm', () => {
  const { runde, griff } = neu();
  const vorher = { ...griff.muffin };
  for (const ort of [{ x: 5, y: 5 }, griff.muffin, griff.ziel!]) {
    runde.druecke(ort);
    runde.lasse(ort);
    runde.drueckeRechts(ort);
  }
  runde.drehe(3);
  runde.drehe(-0.2);
  expect(arten(runde)).toEqual([]);
  expect(runde).toMatchObject({ laerm: 0, geklirrt: 0, stuecke: 0 });
  expect(griff.muffin).toEqual(vorher);
});

test('wird es vor lauter Fiepen laut, sagt das auch der Spruch', () => {
  const { runde } = neu();
  const ergebnis = { ...werteAus(runde), stuecke: 2, gefiept: 3, quote: 0.4 };
  expect(lobart(ergebnis, false)).toBe('laut');
  expect(lobart({ ...ergebnis, griff: 'tragen' }, false)).toBe('gemuetlich');
});

test('jedes Gemüse beim Leuchten hat ein Bild', () => {
  for (const name of beute.leuchten) expect(name in bilder, name).toBe(true);
});
