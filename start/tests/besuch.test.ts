import { describe, expect, test } from 'vitest';
import { zufallAus } from '../../gemeinsam/zufall';
import daten from '../besuch.json';
import { Besucher } from '../besuch/Besucher';
import { wege, type Gelaende, type Kasten } from '../besuch/wege';

const TAKT = 16;
const MINUTEN = 20;

/** Kacheln in Reihen wie auf der Hauptseite, darüber der Titel, darunter der Boden. */
function seite(breite: number, spalten: number, anzahl = 6, luftUnten = 24): Gelaende {
  const [b, h, luecke] = [288, 270, 20];
  const links = (breite - spalten * b - (spalten - 1) * luecke) / 2;
  const kaesten: Kasten[] = [{ id: 'titel', links: breite / 2 - 150, rechts: breite / 2 + 150, oben: 80, unten: 125 }];
  for (let i = 0; i < anzahl; i++) {
    const x = links + (i % spalten) * (b + luecke);
    const y = 157 + Math.floor(i / spalten) * (h + luecke);
    kaesten.push({ id: `kachel-${i}`, links: x, rechts: x + b, oben: y, unten: y + h });
  }
  const boden = kaesten.at(-1)!.unten + luftUnten;
  kaesten.push({ id: 'boden', links: 0, rechts: breite, oben: boden, unten: boden + 40 });
  return { breite, kaesten };
}

const SEITEN: [string, Gelaende][] = [
  ['breit', seite(1280, 3)],
  ['Tablet', seite(768, 2)],
  ['Handy', seite(390, 1)],
];

const ganz = { oben: 0, unten: 5000 };

describe.each(SEITEN)('Seite %s', (_, g) => {
  test('von jeder Kachel kommt man überall hin', () => {
    for (const start of g.kaesten) {
      const gesehen = new Set([start]);
      for (const k of gesehen) for (const w of wege(g, k)) gesehen.add(w.nach);
      expect(gesehen.size, start.id).toBe(g.kaesten.length);
    }
  });

  test.each(['muffin', 'brownie'] as const)('%s klettert, bleibt auf der Seite und steht nie in der Luft', (wer) => {
    const besucher = new Besucher(wer, g, g.kaesten[1], zufallAus(7));
    const fehler: string[] = [];
    let geklettert = false;
    let vorher = besucher.lage;
    for (let t = 0; t < MINUTEN * 60_000; t += TAKT) {
      besucher.weiter(TAKT, ganz);
      const { x, y, winkel, pose } = besucher.lage;
      if (x < 0 || x > g.breite) fehler.push(`außerhalb: ${x}`);
      // Kein Ruck im Bild: In einem Takt geht es nie weiter als ein paar Pixel.
      if (Math.hypot(x - vorher.x, y - vorher.y) > 20) fehler.push(`Ruck bei ${x}, ${y}`);
      if (Math.abs(winkel) === 90) geklettert = true;
      if (winkel === 0 && pose !== 'springen' && !g.kaesten.some((k) => k.oben === y && k.links <= x && x <= k.rechts)) fehler.push(`in der Luft: ${x}, ${y}`);
      vorher = besucher.lage;
    }
    expect(fehler).toEqual([]);
    expect(geklettert).toBe(true);
  });
});

test('auf einen Boden, von dem es nicht zurückgeht, springt niemand', () => {
  const g = seite(1280, 3, 6, daten.wand.greifen + 50);
  for (const k of g.kaesten.filter((k) => k.id !== 'boden')) expect(wege(g, k).map((w) => w.nach.id)).not.toContain('boden');
});

test('wird die Seite schmäler, stehen beide wieder auf ihrer Kachel', () => {
  const [breit, schmal] = [seite(1280, 3), seite(390, 1)];
  const besucher = new Besucher('brownie', breit, breit.kaesten[3], zufallAus(3));
  for (let i = 0; i < 2000; i++) besucher.weiter(TAKT, ganz);
  besucher.versetze(schmal);
  const { x, y } = besucher.lage;
  expect(schmal.kaesten.some((k) => k.oben === y && k.links <= x && x <= k.rechts)).toBe(true);
});

test('wer aus dem Bild gescrollt ist, kommt nach', () => {
  const g = seite(390, 1);
  const besucher = new Besucher('muffin', g, g.kaesten[1], zufallAus(5));
  const unten = { oben: g.kaesten[5].oben - 100, unten: g.kaesten[5].oben + 600 };
  let t = 0;
  for (; t < 180_000 && besucher.lage.y < unten.oben; t += TAKT) besucher.weiter(TAKT, unten);
  expect(besucher.lage.y).toBeGreaterThanOrEqual(unten.oben);
});
