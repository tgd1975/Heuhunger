import { describe, expect, test } from 'vitest';
import { mitteX } from '../src/welt/geometrie';
import type { Leveldaten } from '../src/welt/typen';
import { Paar, Person } from './Paar';

const BREIT = 30;
/** Ein kleines Übungslevel: Decke frei, eine Zeile Dinge, darunter Boden. */
const flach = (zeile: string, rest: Partial<Leveldaten> = {}, boden = '#'.repeat(BREIT)): Leveldaten => ({
  id: 'probe', welt: 'auslauf', figuren: ['muffin', 'brownie'], mut: 99,
  karte: ['#'.padEnd(BREIT - 1, '.') + '#', '#'.padEnd(BREIT - 1, '.') + '#', zeile.padEnd(BREIT - 1, '.') + '#', boden, '#'.repeat(BREIT)],
  ...rest,
});
const beet = (pflanzen: string): Leveldaten => flach(`#HB.M.${pflanzen}`, { welt: 'garten', figuren: ['brownie', 'muffin'], zeit: 30 });

describe('Steuern', () => {
  test('beide bewegen sich im selben Schritt, jede mit eigenen Tasten', () => {
    const p = new Paar(flach('#H....M...B'));
    const [m, b] = [p.spalte('muffin'), p.spalte('brownie')];
    p.halte(['links'], ['rechts'], 0.5);
    expect(p.spalte('muffin')).toBeLessThan(m - 1);
    expect(p.spalte('brownie')).toBeGreaterThan(b + 1);
  });

  test('Wechseln gibt es nicht, und Pfeifen ist nur ein Zuruf', () => {
    const p = new Paar(flach('#H.M.....B'));
    p.tick([[], ['wechsel', 'pfiff']], [[], ['wechsel', 'pfiff']]);
    expect(p.gemeldet).toEqual(expect.arrayContaining(['pfiff:muffin', 'pfiff:brownie']));
    expect(p.gemeldet.some((e) => /wechsel|folgt|bleibt/.test(e))).toBe(false);
    const vorher = p.spalte('brownie');
    p.halte(['rechts'], [], 1);
    expect(p.spalte('brownie')).toBe(vorher);
  });

  test('beide sehen, was die andere Figur entdeckt', () => {
    const p = new Paar(flach('#HM.....B..L..d'));
    p.halte(['sinn'], ['sinn'], 0.6);
    expect(p.welt.sondiert).toBeGreaterThan(0);
    expect(p.welt.gerochen.map((g) => g.art).sort()).toEqual(['leckerli', 'spur']);
  });
});

describe('Schieben', () => {
  test('Süßkartoffel: Danebenstehen reicht nicht, gemeinsam geht es', () => {
    const p = new Paar(flach('#H.B.M..S'));
    const kartoffel = p.welt.brocken[0];
    p.halte(['rechts'], ['rechts'], 0.6);
    p.halte([], [], 0.1);
    const vorher = kartoffel.x;
    p.halte(['rechts'], [], 1.5);
    expect(kartoffel.x).toBe(vorher);
    p.halte(['rechts'], ['rechts'], 1.5);
    expect(kartoffel.x).toBeGreaterThan(vorher + 20);
  });

  test('zu zweit geht es nicht schneller als erlaubt', () => {
    const p = new Paar(flach('#H.B.M..K'));
    p.halte(['rechts'], ['rechts'], 1);
    const vorher = p.welt.brocken[0].x;
    p.halte(['rechts'], ['rechts'], 1);
    expect(p.welt.brocken[0].x - vorher).toBeLessThan(p.welt.daten.bewegung.schiebetempo + 2);
  });

  test('wer von der anderen Seite dagegenhält, blockiert', () => {
    const p = new Paar(flach('#H.M..K..B'));
    p.halte(['rechts'], ['links'], 0.6);
    const start = p.welt.brocken[0].x;
    p.halte(['rechts'], ['links'], 1);
    expect(Math.abs(p.welt.brocken[0].x - start)).toBeLessThan(2);
  });
});

test('Wegschnappen: Wer zuerst beißt, bekommt es', () => {
  const p = new Paar(beet('..l'));
  const [m, b] = [new Person(p, 'muffin'), new Person(p, 'brownie')];
  function* hin(wer: Person) {
    yield* wer.halte(['rechts', 'fressen'], 1.5);
  }
  p.spiele({ muffin: hin(m), brownie: hin(b) });
  // Muffin steht näher, für Brownie bleibt der Stummel.
  expect(p.figur('muffin').ernte).toBe(3);
  expect(p.figur('brownie').ernte).toBe(0);
});

test('Wegschnappen geht auch bei Rätselfutter', () => {
  const p = new Paar(flach('#H.M.K.B'));
  p.halte(['rechts'], ['links'], 0.2);
  p.tick([['fressen'], ['fressen']]);
  expect(p.welt.brocken[0].stufe).toBe(1);
  p.tick([[]], [['fressen'], ['fressen']]);
  expect(p.gemeldet).toContain('weggefressen:brownie');
});

test('Erwischt wird nur, wer hineintappt', () => {
  const p = new Paar(flach('#H.M.B', {}, `${'#'.repeat(10)}wwwwww${'#'.repeat(BREIT - 16)}`));
  p.duldet = 1;
  p.halte([], ['rechts'], 2);
  expect(p.gemeldet).toContain('erwischt:brownie');
  expect(p.gemeldet).not.toContain('erwischt:muffin');
  // Muffin ist die ganze Zeit frei beweglich geblieben.
  const vorher = p.spalte('muffin');
  p.halte(['rechts'], [], 0.3);
  expect(p.spalte('muffin')).toBeGreaterThan(vorher + 1);
});

test('Der Vogel holt zu zweit auch die zweite Figur, wenn sie im Freien steht', () => {
  const p = new Paar(flach('#H.M.....B', { gefahr: { art: 'vogel', von: 7, bis: 20, ruhe: 0.5, warnung: 0.5, aktiv: 0.5 } }));
  p.duldet = 9;
  p.halte([], [], 1.5);
  expect(p.gemeldet).toContain('erwischt:brownie');
  expect(p.gemeldet).not.toContain('erwischt:muffin');
});

describe('Boot', () => {
  const see = flach('#H.M.B', {}, `${'#'.repeat(10)}wwwwwwwwww${'#'.repeat(BREIT - 20)}`);

  /** Legt ein leeres Boot mitten in den See und stellt beide Figuren hin. */
  function mitBoot(muffin: number, brownie: number): Paar {
    const p = new Paar({ ...see, karte: see.karte.map((z, i) => (i === 2 ? '#H.M.B.........P'.padEnd(BREIT - 1, '.') + '#' : z)) });
    p.welt.brocken[0].stufe = 1;
    p.figur('muffin').x = muffin * 16;
    p.figur('brownie').x = brownie * 16;
    return p;
  }

  test('treibt zu der Figur, die am Ufer wartet', () => {
    const p = mitBoot(3, 21);
    const vorher = mitteX(p.welt.brocken[0]);
    p.halte([], [], 6);
    expect(mitteX(p.welt.brocken[0])).toBeGreaterThan(vorher + 10);
  });

  test('holt die zweite ab, nicht die, die gerade ausgestiegen ist', () => {
    const p = mitBoot(7, 21);
    p.welt.brocken[0].zuletzt = [p.figur('brownie')];
    const vorher = mitteX(p.welt.brocken[0]);
    p.halte([], [], 6);
    expect(mitteX(p.welt.brocken[0])).toBeLessThan(vorher - 10);
  });

  test('bleibt liegen, solange niemand wartet', () => {
    const p = mitBoot(2, 27);
    p.halte([], [], 1);
    const vorher = mitteX(p.welt.brocken[0]);
    p.halte([], [], 5);
    expect(mitteX(p.welt.brocken[0])).toBe(vorher);
  });
});

test('Allein weiter: eine Figur bleibt stehen, Wechseln und Nachlaufen gehen wieder', () => {
  const p = new Paar(flach('#H.M.....B'));
  p.halte(['rechts'], ['rechts'], 0.2);
  p.welt.spieleAllein('brownie');
  expect(p.welt.zuZweit).toBe(false);
  expect(p.welt.figur.wer).toBe('brownie');
  const muffin = p.spalte('muffin');
  p.halte(['rechts'], ['rechts'], 0.3);
  expect(p.spalte('muffin')).toBe(muffin);
  p.tick([[]], [[], ['pfiff']]);
  expect(p.gemeldet).toContain('folgt:muffin');
  p.halte([], [], 1);
  expect(p.spalte('muffin')).toBeGreaterThan(muffin + 1);
  p.tick([[]], [[], ['wechsel']]);
  expect(p.welt.figur.wer).toBe('muffin');
});

test('Allein weiter vor dem Treffen: Gespielt wird die erste Figur', () => {
  const p = new Paar('2-1');
  p.welt.spieleAllein('muffin');
  expect(p.welt.figur.wer).toBe('brownie');
});

describe('Garten', () => {
  test('gemeinsam: Alles kommt in einen Topf, und jede Ernte wird mitgezählt', () => {
    const p = new Paar('wiese');
    const [m, b] = [new Person(p, 'muffin'), new Person(p, 'brownie')];
    p.spiele({
      muffin: m.geh(36, { mit: ['fressen'], springt: true }),
      brownie: b.geh(16, { mit: ['fressen'], springt: true }),
    });
    const [muffin, brownie] = [p.figur('muffin').ernte, p.figur('brownie').ernte];
    expect(muffin).toBeGreaterThan(3);
    expect(brownie).toBeGreaterThan(3);
    expect(p.welt.punkte).toBe(muffin + brownie);
  });

  test('Wettfressen: Lorbeer kostet nur die eigene halbe Ernte', () => {
    const p = new Paar(beet('.l.l.l.X'));
    p.duldet = 1;
    p.figur('brownie').ernte = 10;
    p.spiele({ muffin: new Person(p, 'muffin').bis(() => p.welt.erwischt > 0, ['rechts', 'fressen']) });
    expect(p.figur('muffin').ernte).toBe(4);
    expect(p.figur('brownie').ernte).toBe(10);
  });

  test('Wettfressen endet für beide zugleich', () => {
    const p = new Paar(beet('*'));
    p.halte([], [], 31);
    expect(p.welt.fertig).toBe(true);
  });
});
