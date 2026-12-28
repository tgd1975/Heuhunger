import { describe, expect, test } from 'vitest';
import regeln from '../daten/regeln.json';
import tragen from '../daten/arten/tragen.json';
import schleichen from '../daten/arten/schleichen.json';
import schnappen from '../daten/arten/schnappen.json';
import { abstand } from '../src/regeln/rechnen';
import { Runde } from '../src/regeln/Runde';
import type { Schleichen } from '../src/regeln/Schleichen';
import type { Schnappen } from '../src/regeln/Schnappen';
import { Strecke } from '../src/regeln/Strecke';
import type { Tragen } from '../src/regeln/Tragen';
import { SCHRITT, wuerfel } from './Testhand';

const arten = (runde: Runde): string[] => runde.nimmEreignisse().map((e) => e.art);
const SAATEN = Array.from({ length: 60 }, (_, i) => i + 1);

describe('Schnappen', () => {
  test('das Gemüse bleibt am Tisch, liegt nie schon unter dem Zeiger und entwischt ohne Lärm', () => {
    for (const saat of SAATEN.slice(0, 15)) {
      const runde = new Runde('schnappen', wuerfel(saat), 1);
      const griff = runde.griff as Schnappen;
      let nr = 0;
      while (!runde.vorbei) {
        runde.schritt(SCHRITT);
        const z = griff.ziel;
        if (!z) continue;
        if (z.nr !== nr) expect(abstand(z, runde.zeiger)).toBeGreaterThanOrEqual(schnappen.abstandMin - 1);
        nr = z.nr;
        expect(z.x > 14 && z.x < 306 && z.y > 30 && z.y < 168).toBe(true);
      }
      expect(runde.entwischt).toBeGreaterThan(10);
      expect(runde.laerm).toBe(0);
    }
  });
});

describe('Schleichen', () => {
  test.each([0, 0.5, 1])('Gasse bei Schwierigkeit %d: frei von Gläsern, dicht gesäumt, ganz im Bild', (schwierigkeit) => {
    for (const saat of SAATEN) {
      const strecke = new Strecke(99, saat % 2 === 0, schwierigkeit, wuerfel(saat));
      for (const glas of strecke.glaeser) {
        const nah = Math.min(...strecke.punkte.map((p) => abstand(p, glas)));
        expect(nah).toBeGreaterThanOrEqual(strecke.halb + schleichen.glas - 0.51);
        expect(glas.y > 24 && glas.y < 174).toBe(true);
      }
      expect(strecke.glaeser.length).toBeGreaterThan(28);
      expect(strecke.laenge).toBeLessThan(420);
    }
  });

  function drin(): { runde: Runde; griff: Schleichen } {
    const runde = new Runde('schleichen', wuerfel(4));
    const griff = runde.griff as Schleichen;
    runde.bewege(griff.marke);
    expect(arten(runde)).toEqual(['los']);
    return { runde, griff };
  }

  test('ein Sprung quer über den Tisch zählt nicht als geschlichen', () => {
    const { runde, griff } = drin();
    runde.bewege({ x: 60, y: 165 });
    runde.bewege(griff.strecke.ende);
    expect(runde.stuecke).toBe(0);
  });

  test('nach dem Klirren geht es an derselben Stelle weiter', () => {
    const { runde, griff } = drin();
    for (let s = 0; s < 100; s += 3) runde.bewege(griff.strecke.punkt(s));
    const { s } = griff;
    expect(s).toBeGreaterThan(90);
    runde.bewege({ x: griff.marke.x, y: 30 });
    expect(arten(runde)).toEqual(['klirr']);
    expect(griff.aktiv).toBe(false);
    runde.bewege({ x: 200, y: 30 });
    expect(arten(runde)).toEqual([]);
    runde.bewege(griff.marke);
    expect(griff.aktiv).toBe(true);
    expect(griff.s).toBeGreaterThanOrEqual(s);
  });

  test('am Anfang darf man leise wieder hinaus', () => {
    const { runde, griff } = drin();
    runde.bewege({ x: 5, y: griff.marke.y });
    expect(arten(runde)).toEqual([]);
    expect(griff.aktiv).toBe(false);
  });
});

describe('Tragen', () => {
  function neu(koennen = 0): { runde: Runde; griff: Tragen } {
    const runde = new Runde('tragen', wuerfel(5), koennen);
    return { runde, griff: runde.griff as Tragen };
  }
  const gewuenscht = (g: Tragen, nr: number) => g.stuecke.find((s) => s.beute.bild === g.schuesseln[nr].wunsch)!;

  test('jeder wünscht sich etwas anderes, und beides liegt am Tisch', () => {
    const { runde, griff } = neu();
    for (let i = 0; i < 60; i++) {
      const [a, b] = griff.schuesseln;
      expect(a.wunsch).not.toBe(b.wunsch);
      const { x, y } = gewuenscht(griff, i % 2);
      expect(gewuenscht(griff, 1 - (i % 2))).toBeDefined();
      griff.druecke({ x, y });
      griff.lasse(griff.schuesseln[i % 2]);
    }
    expect(runde.stuecke).toBe(60);
  });

  test('nur klicken statt halten gibt einen Hinweis und keinen Lärm', () => {
    const { runde, griff } = neu();
    const { x, y } = griff.stuecke[0];
    runde.druecke({ x, y });
    runde.lasse({ x: x + 2, y });
    expect(arten(runde)).toEqual(['genommen', 'nur_getippt']);
    expect(runde.laerm).toBe(0);
  });

  test('die falsche Schüssel und der Tisch klirren, das Stück liegt wieder an seinem Platz', () => {
    const { runde, griff } = neu();
    const { x, y, nr } = gewuenscht(griff, 0);
    runde.druecke({ x, y });
    runde.lasse(griff.schuesseln[1]);
    expect(arten(runde)).toEqual(['genommen', 'mag_nicht', 'klirr']);
    runde.druecke({ x, y });
    runde.lasse({ x: 160, y: 155 });
    expect(arten(runde)).toEqual(['genommen', 'klirr']);
    expect(griff.stuecke.find((s) => s.nr === nr)).toMatchObject({ x, y });
  });

  test('wer trägt, muss um die Gläser herum. Mit leeren Pfoten geht es drüber', () => {
    const { runde, griff } = neu(1);
    expect(griff.glaeser.length).toBeGreaterThan(2);
    const [glas] = griff.glaeser;
    runde.bewege({ x: glas.x, y: 170 });
    runde.bewege({ x: glas.x, y: 30 });
    expect(arten(runde)).toEqual([]);
    const { x, y } = griff.stuecke[0];
    runde.druecke({ x, y });
    runde.bewege({ x: glas.x, y: 90 });
    runde.bewege({ x: glas.x, y: 140 });
    expect(arten(runde)).toEqual(['genommen', 'klirr']);
    expect(griff.getragen).toBeUndefined();
  });

  describe('wer zu lange wartet', () => {
    const [geduldig, ungeduldig] = tragen.geduldMs;
    const warte = (runde: Runde, ms: number): void => {
      for (let t = 0; t < ms; t += 10) runde.schritt(10);
    };

    test('wird zuerst zappelig und fiept dann genau einmal, das ist Lärm, aber kein Fehlgriff', () => {
      const { runde, griff } = neu();
      runde.serie = 4;
      warte(runde, geduldig - tragen.unruhigMs - 10);
      expect(griff.schuesseln.some((s) => griff.unruhig(s))).toBe(false);
      warte(runde, 10);
      expect(griff.schuesseln.every((s) => griff.unruhig(s))).toBe(true);
      expect(arten(runde)).toEqual([]);
      warte(runde, tragen.unruhigMs + 20);
      expect(arten(runde)).toEqual(['fiept', 'fiept']);
      expect(griff.schuesseln.some((s) => griff.unruhig(s))).toBe(false);
      expect(runde).toMatchObject({ laerm: 2, gefiept: 2, geklirrt: 0, serie: 4 });
      warte(runde, geduldig);
      expect(arten(runde)).toEqual([]);
    });

    test('ein neuer Wunsch fängt von vorn an, je kniffliger, desto kürzer', () => {
      const { runde, griff } = neu();
      warte(runde, geduldig - 100);
      runde.schwierigkeit = 1;
      const { x, y } = gewuenscht(griff, 0);
      runde.druecke({ x, y });
      griff.lasse(griff.schuesseln[0]);
      expect(griff.schuesseln[0]).toMatchObject({ wartetMs: 0, geduldMs: ungeduldig, gefiept: false });
      expect(griff.schuesseln[1].wartetMs).toBeGreaterThan(0);
    });

    test('als dritter Lärm macht es das Licht an, der andere fiept erst danach', () => {
      const { runde } = neu();
      runde.klirre({ x: 160, y: 5 });
      runde.klirre({ x: 160, y: 5 });
      runde.nimmEreignisse();
      warte(runde, Math.ceil(geduldig / 10) * 10 + 500);
      expect(arten(runde)).toEqual(['fiept', 'licht_an']);
      warte(runde, regeln.laerm.lichtMs);
      expect(arten(runde)).toEqual(['licht_aus', 'fiept']);
      expect(runde.laerm).toBe(1);
    });
  });

  test('Gläser stehen nie so, dass es keinen Weg gibt', () => {
    for (const saat of SAATEN) {
      const runde = new Runde('tragen', wuerfel(saat), 1);
      runde.schwierigkeit = 1;
      const { glaeser } = runde.griff as Tragen;
      const frei = Array.from({ length: 260 }, (_, i) => 30 + i).filter((x) => glaeser.every((g) => Math.abs(g.x - x) > tragen.glas + 4));
      expect(frei.length).toBeGreaterThan(40);
    }
  });
});
