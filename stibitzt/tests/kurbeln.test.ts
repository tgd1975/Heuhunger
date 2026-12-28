import { describe, expect, test } from 'vitest';
import kurbeln from '../daten/arten/kurbeln.json';
import beute from '../daten/beute.json';
import regeln from '../daten/regeln.json';
import bilder from '../../gemeinsam/daten/bilder.json';
import { werteAus } from '../src/regeln/auswertung';
import { type Brett, glasOben, type Kurbeln } from '../src/regeln/Kurbeln';
import { Runde } from '../src/regeln/Runde';
import type { Ereignis } from '../src/regeln/typen';
import { ANFAENGER, GEUEBT, Testhand, wuerfel } from './Testhand';

const K = kurbeln;
/** So hoch ist die Leiste oben am Bild */
const LEISTE_HOCH = 19;

function warte(runde: Runde, ms: number): void {
  for (let t = 0; t < ms; t += 10) runde.schritt(10);
}

function neu(saat = 3, koennen = 0): { runde: Runde; griff: Kurbeln } {
  const runde = new Runde('kurbeln', wuerfel(saat), koennen);
  return { runde, griff: runde.griff as Kurbeln };
}

const arten = (runde: Runde): Ereignis['art'][] => runde.nimmEreignisse().map((e) => e.art);

/** Rasten bis in die Mitte des Streifens, auch Bruchteile. */
const bisMitte = (g: Kurbeln): number => (g.ziel!.y - g.korb) / K.raste;

/** So viele ganze Rasten, bis der Korb im Streifen ist. */
function ganzeRasten(g: Kurbeln): number {
  const { y, halb, richtung } = g.ziel!;
  return richtung * Math.ceil(((y - g.korb) * richtung - halb) / K.raste);
}

/** Einzeln drehen, wie mit dem Rad an der Maus. */
function drehe(runde: Runde, rasten: number): void {
  for (let i = 0; i < Math.abs(rasten); i++) runde.drehe(Math.sign(rasten));
}

/** Bis ans Glas, egal wie weit es ist. */
function insGlas(runde: Runde, griff: Kurbeln): void {
  const { richtung } = griff.ziel!;
  for (let i = 0; i < 60 && !griff.schwingtMs && runde.licht <= 0; i++) runde.drehe(richtung);
}

/** Mit ganzen Rasten in den Streifen, stillhalten, bis das nächste Ziel da ist. */
function hole(runde: Runde, griff: Kurbeln): void {
  drehe(runde, ganzeRasten(griff));
  warte(runde, K.haltMs + 20);
  warte(runde, K.rollMs + 20);
}

describe('stillhalten', () => {
  test('im Streifen 450 ms still, dann ist es im Korb, und das nächste liegt mindestens 7 Rasten weg', () => {
    for (let saat = 1; saat <= 30; saat++) {
      const { runde, griff } = neu(saat);
      for (let i = 0; i < 8; i++) {
        expect(Math.abs(griff.ziel!.y - griff.korb)).toBeGreaterThanOrEqual(K.abstandRasten * K.raste);
        drehe(runde, ganzeRasten(griff));
        warte(runde, K.haltMs - 20);
        expect(runde.stuecke).toBe(i);
        warte(runde, 40);
        expect(runde.stuecke).toBe(i + 1);
        expect(griff.ziel).toBeUndefined();
        warte(runde, K.rollMs);
      }
      expect(runde.laerm).toBe(0);
    }
  });

  test('wer zu kurz hält und weiterdreht, fängt von vorn an', () => {
    const { runde, griff } = neu();
    drehe(runde, ganzeRasten(griff));
    warte(runde, K.haltMs - 60);
    expect(griff.fortschritt).toBeGreaterThan(0.8);
    // Eine Raste weiter, der Streifen ist breit genug dafür.
    runde.drehe(griff.ziel!.richtung);
    warte(runde, 20);
    expect(griff.fortschritt).toBeLessThan(0.05);
    warte(runde, K.haltMs - 60);
    expect(runde.stuecke).toBe(0);
    warte(runde, 100);
    expect(runde.stuecke).toBe(1);
  });

  test('wer den Streifen verlässt, hat nichts angespart', () => {
    const { runde, griff } = neu();
    drehe(runde, ganzeRasten(griff));
    warte(runde, K.haltMs - 40);
    drehe(runde, -griff.ziel!.richtung * 8);
    warte(runde, K.haltMs * 3);
    expect(runde.stuecke).toBe(0);
    expect(griff.fortschritt).toBe(0);
  });

  test('ein Zittern unter einem Pixel stört nicht', () => {
    const { runde, griff } = neu();
    drehe(runde, ganzeRasten(griff));
    for (let t = 0; t <= K.haltMs; t += 50) {
      runde.drehe(t % 100 ? 0.05 : -0.05);
      warte(runde, 50);
    }
    expect(runde.stuecke).toBe(1);
  });

  test('vor dem Streifen zählt nichts', () => {
    const { runde, griff } = neu();
    warte(runde, K.haltMs * 4);
    expect(runde.stuecke).toBe(0);
    expect(griff.fortschritt).toBe(0);
  });
});

describe('das Glas', () => {
  test('wer zu weit dreht, klirrt, und der Korb ist wieder, wo er losgefahren ist', () => {
    const { runde, griff } = neu();
    const von = griff.korb;
    const ziel = griff.ziel!;
    insGlas(runde, griff);
    expect(arten(runde)).toEqual(['klirr']);
    expect(griff.korb).toBe(von);
    expect(griff.ziel).toBe(ziel);
    expect(runde).toMatchObject({ laerm: 1, geklirrt: 1, stuecke: 0 });
  });

  test('knapp davor klirrt es noch nicht, am Glas schon', () => {
    const { runde, griff } = neu();
    const { anstoss, richtung } = griff.ziel!;
    for (let i = 0; i < 40 && (anstoss - griff.korb) * richtung > K.raste; i++) runde.drehe(richtung);
    runde.drehe((anstoss - richtung * 0.5 - griff.korb) / K.raste);
    expect(arten(runde)).toEqual([]);
    runde.drehe((richtung * 0.5) / K.raste);
    expect(arten(runde)).toEqual(['klirr']);
  });

  test('während er zurückschwingt, zählt das Rad nicht', () => {
    const { runde, griff } = neu();
    const von = griff.korb;
    insGlas(runde, griff);
    drehe(runde, 5 * griff.ziel!.richtung);
    runde.drehe(-3);
    warte(runde, K.zurueckMs - 30);
    drehe(runde, ganzeRasten(griff));
    expect(griff.korb).toBe(von);
    warte(runde, 60);
    hole(runde, griff);
    expect(runde.stuecke).toBe(1);
  });

  test('beim dritten Anstoßen geht das Licht an, danach geht es weiter', () => {
    const { runde, griff } = neu();
    for (let i = 0; i < regeln.laerm.grenze; i++) {
      insGlas(runde, griff);
      warte(runde, K.zurueckMs + 20);
    }
    expect(arten(runde)).toEqual(['klirr', 'klirr', 'klirr', 'licht_an']);
    warte(runde, regeln.laerm.lichtMs);
    expect(arten(runde)).toEqual(['licht_aus']);
    hole(runde, griff);
    expect(runde.stuecke).toBe(1);
  });
});

describe('Licht und Pause mitten in der Fahrt', () => {
  function unterwegs(): { runde: Runde; griff: Kurbeln } {
    const { runde, griff } = neu();
    drehe(runde, Math.trunc(bisMitte(griff) / 2));
    return { runde, griff };
  }

  test('bei Licht zählt das Rad nicht, der Korb hängt danach noch dort', () => {
    const { runde, griff } = unterwegs();
    const hier = griff.korb;
    const ziel = griff.ziel;
    for (let i = 0; i < regeln.laerm.grenze; i++) runde.klirre({ x: 0, y: 0 });
    drehe(runde, 6);
    runde.drehe(-2.5);
    expect(griff.korb).toBe(hier);
    warte(runde, regeln.laerm.lichtMs + 20);
    expect(griff.korb).toBe(hier);
    expect(griff.ziel).toBe(ziel);
    hole(runde, griff);
    expect(runde.stuecke).toBe(1);
  });

  test('das Stillhalten fängt nach Licht oder Pause von vorn an', () => {
    const { runde, griff } = neu();
    drehe(runde, ganzeRasten(griff));
    warte(runde, K.haltMs - 40);
    griff.unterbrich();
    expect(griff.fortschritt).toBe(0);
    warte(runde, K.haltMs - 40);
    expect(runde.stuecke).toBe(0);
    warte(runde, 80);
    expect(runde.stuecke).toBe(1);
  });
});

describe('das Rad', () => {
  test('Bruchteile vom Touchpad zählen genauso', () => {
    const { runde, griff } = neu();
    const vorher = griff.korb;
    runde.drehe(0.25);
    expect(griff.korb).toBeCloseTo(vorher + K.raste / 4);
    for (let i = 0; i < 1000 && Math.abs(griff.ziel!.y - griff.korb) > 0.3; i++) runde.drehe(Math.sign(bisMitte(griff)) * 0.07);
    expect(Math.abs(griff.ziel!.y - griff.korb)).toBeLessThanOrEqual(0.3);
    warte(runde, K.haltMs + 20);
    expect(runde.stuecke).toBe(1);
  });

  test('oben und unten ist der Weg zu Ende, ohne Lärm', () => {
    for (let saat = 1; saat <= 20; saat++) {
      const { runde, griff } = neu(saat);
      const { richtung } = griff.ziel!;
      drehe(runde, -richtung * 80);
      expect(griff.korb).toBe(richtung > 0 ? K.weg.oben : K.weg.unten);
      expect(arten(runde)).toEqual([]);
      hole(runde, griff);
      expect(runde.stuecke).toBe(1);
      expect(runde.laerm).toBe(0);
    }
  });

  test.each([0, 0.5, 1])('bei Schwierigkeit %d ist jedes Ziel mit ganzen Rasten erreichbar, und alles bleibt im Bild', (schwierigkeit) => {
    for (let saat = 1; saat <= 200; saat++) {
      const { runde, griff } = neu(saat);
      for (let i = 0; i < 12; i++) {
        const stuecke = runde.stuecke;
        runde.schwierigkeit = schwierigkeit;
        hole(runde, griff);
        expect(runde.stuecke, `Saat ${saat}, Ziel ${i}`).toBe(stuecke + 1);
        pruefeImBild(griff.ziel!, griff.korb);
        // Ein Touchpad lässt den Korb irgendwo zwischen den Rasten hängen.
        runde.drehe((saat % 7) / 7 - 0.5);
      }
      expect(runde.geklirrt).toBe(0);
    }
  });

  test('der Streifen wird enger und das Glas rückt näher', () => {
    const bei = (schwierigkeit: number): Brett => {
      const { runde, griff } = neu();
      runde.schwierigkeit = schwierigkeit;
      // Die Schwierigkeit gilt ab dem nächsten Ziel.
      drehe(runde, ganzeRasten(griff));
      warte(runde, K.haltMs + 20);
      runde.schwierigkeit = schwierigkeit;
      warte(runde, K.rollMs + 20);
      return griff.ziel!;
    };
    const abstaende = ({ y, halb, anstoss, richtung }: Brett): number[] => [halb, (anstoss - y) * richtung - halb];
    expect(abstaende(bei(0))).toEqual([10, 14]);
    expect(abstaende(bei(1))).toEqual([5, 6]);
  });
});

/** Streifen, Glas samt Brett und der Korb davor: alles unter der Leiste und im Bild, und der Korb kommt hin. */
function pruefeImBild(ziel: Brett, korb: number): void {
  const oben = glasOben(ziel);
  expect(oben).toBeGreaterThan(LEISTE_HOCH);
  expect(oben + K.glas.hoehe + K.glas.brett).toBeLessThanOrEqual(180);
  expect(ziel.y - ziel.halb).toBeGreaterThan(LEISTE_HOCH);
  expect(ziel.y + ziel.halb).toBeLessThan(180);
  expect(ziel.anstoss).toBeGreaterThanOrEqual(K.weg.oben);
  expect(ziel.anstoss).toBeLessThanOrEqual(K.weg.unten);
  // Das Glas steht hinter dem Ziel, also in Fahrtrichtung.
  expect(Math.sign(ziel.y - korb)).toBe(ziel.richtung);
  expect((ziel.anstoss - ziel.y) * ziel.richtung).toBeGreaterThan(ziel.halb);
}

test('klicken macht keinen Lärm, sondern sagt, dass man drehen muss', () => {
  const { runde, griff } = neu();
  const vorher = griff.korb;
  runde.druecke({ x: 5, y: 25 });
  runde.lasse({ x: 5, y: 25 });
  runde.drueckeRechts({ x: 300, y: 170 });
  runde.bewege({ x: 10, y: 30 });
  const ereignisse = runde.nimmEreignisse();
  expect(ereignisse.map((e) => e.art)).toEqual(['hinweis', 'hinweis']);
  expect(ereignisse[0]).toMatchObject({ text: 'drehen', ort: { x: K.korb.x, y: vorher } });
  expect(runde).toMatchObject({ laerm: 0, geklirrt: 0, stuecke: 0 });
  expect(griff.korb).toBe(vorher);
});

test('wer hin und her korrigiert, hat die unruhigere Hand', () => {
  const ruhe = (hinUndHer: number): number => {
    const { runde, griff } = neu();
    drehe(runde, ganzeRasten(griff));
    for (let i = 0; i < hinUndHer; i++) {
      runde.drehe(-1);
      runde.drehe(1);
    }
    warte(runde, K.haltMs + 20);
    return runde.ruhe[0];
  };
  expect(ruhe(0)).toBeCloseTo(1);
  expect(ruhe(4)).toBeLessThan(0.75);
});

test('die Zeit zählt ab dem neuen Ziel, samt Anstoßen', () => {
  const { runde, griff } = neu();
  insGlas(runde, griff);
  warte(runde, 2000);
  hole(runde, griff);
  expect(runde.zeiten[0]).toBeGreaterThan(2000);
  expect(werteAus(runde).quote).toBeCloseTo(1 / 2);
});

test('jedes Gemüse beim Kurbeln hat ein Bild', () => {
  for (const name of beute.kurbeln) expect(name in bilder, name).toBe(true);
});

test('die Testhand: geübt ohne Anstoßen, am Anfang auch einmal ins Glas', () => {
  let geklirrt = 0;
  for (let saat = 1; saat <= 6; saat++) {
    expect(new Testhand('kurbeln', GEUEBT, saat).spiele().runde.geklirrt).toBe(0);
    geklirrt += new Testhand('kurbeln', ANFAENGER, saat).spiele().runde.geklirrt;
  }
  expect(geklirrt).toBeGreaterThan(3);
});
