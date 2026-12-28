import { describe, expect, test, vi } from 'vitest';
import eingabe from '../daten/eingabe.json';
import { hoereRad, rasten, tasteVon } from '../src/eingabe/maus';
import { Runde } from '../src/regeln/Runde';
import type { Griffart } from '../src/regeln/typen';
import { wuerfel } from './Testhand';

test('links und rechts, am Mac ist Ctrl-Klick die rechte Taste', () => {
  expect(tasteVon(0, false, false)).toBe('links');
  expect(tasteVon(2, false, false)).toBe('rechts');
  expect(tasteVon(1, false, false)).toBeUndefined();
  expect(tasteVon(0, true, true)).toBe('rechts');
  expect(tasteVon(0, true, false)).toBe('links');
});

test('das Rad kommt in Rasten an, auch in Bruchteilen, höchstens drei auf einmal', () => {
  const { pixelJeRaste, zeilenJeRaste, rastenHoechstens } = eingabe;
  expect(rasten(pixelJeRaste, 0)).toBe(1);
  expect(rasten(-pixelJeRaste / 25, 0)).toBeCloseTo(-0.04);
  expect(rasten(zeilenJeRaste, 1)).toBe(1);
  expect(rasten(5000, 0)).toBe(rastenHoechstens);
  expect(rasten(-90, 1)).toBe(-rastenHoechstens);
});

test('meldet Windows je Raste eine Bildschirmseite, zählt das als eine Raste', () => {
  expect(rasten(1, 2)).toBe(1);
  expect(rasten(-1, 2)).toBe(-1);
});

/** Was beim Zuhören ankommt. Je Ereignis: Zeit in ms, Weg und Einheit. */
function gehoert(mac: boolean, ereignisse: [number, number, number?][]): number[] {
  let hoerer: ((e: object) => void) | undefined;
  const flaeche = { addEventListener: (_: string, h: (e: object) => void) => (hoerer = h), removeEventListener: vi.fn() };
  const gedreht: number[] = [];
  hoereRad(flaeche as unknown as HTMLElement, (n) => gedreht.push(n), mac);
  for (const [timeStamp, deltaY, deltaMode = 0] of ereignisse) {
    hoerer!({ timeStamp, deltaY, deltaMode, ctrlKey: false, preventDefault: vi.fn() });
  }
  return gedreht;
}

const { pauseMs, abPixel } = eingabe.mac;

describe('am Mac', () => {
  const langsam: [number, number, number?][] = [[1000, 4], [1200, 4], [1400, -4], [1600, abPixel], [1800, 1, 1]];

  test('eine langsame Raste der Maus wird eine ganze, mit ihrem Vorzeichen', () => {
    expect(gehoert(true, langsam)).toEqual([1, 1, -1, 1, 1]);
  });

  test('eine dichte Folge vom Touchpad bleibt bei Bruchteilen', () => {
    const wischen: [number, number][] = [1, 4, 12, 20, 12, 4].map((weit, i) => [1000 + i * 16, weit]);
    expect(gehoert(true, wischen)).toEqual(wischen.map(([, weit]) => weit / eingabe.pixelJeRaste));
    // Erst eine Pause macht das nächste Ereignis wieder zur ganzen Raste.
    expect(gehoert(true, [[1000, 4], [1000 + pauseMs, 4], [1001 + pauseMs * 2, 4]])).toEqual([1, 0.04, 1]);
  });

  test('ein Zittern unter drei Pixeln zählt nur so viel, wie es ist, und die Obergrenze bleibt', () => {
    expect(gehoert(true, [[1000, abPixel - 1]])).toEqual([(abPixel - 1) / eingabe.pixelJeRaste]);
    expect(gehoert(true, [[1000, 5000], [2000, -90, 1]])).toEqual([eingabe.rastenHoechstens, -eingabe.rastenHoechstens]);
  });

  test('ohne Mac bleiben dieselben Werte Bruchteile', () => {
    expect(gehoert(false, langsam)).toEqual([0.04, 0.04, -0.04, abPixel / eingabe.pixelJeRaste, 1 / eingabe.zeilenJeRaste]);
  });
});

/**
 * Ein Rad-Ereignis, wie Firefox es liefert: Wer zuerst nach der Einheit fragt, bekommt Zeilen,
 * wer zuerst nach dem Weg fragt, bekommt Pixel, auch bei der Einheit.
 */
function wieFirefox(zeilen: number, pixel: number, ctrlKey = false) {
  let zuerst: 'einheit' | 'weg' | undefined;
  return {
    ctrlKey,
    preventDefault: vi.fn(),
    get deltaMode(): number {
      zuerst ??= 'einheit';
      return zuerst === 'einheit' ? 1 : 0;
    },
    get deltaY(): number {
      zuerst ??= 'weg';
      return zuerst === 'einheit' ? zeilen : pixel;
    },
  };
}

test('das Rad fragt zuerst nach der Einheit, hält die Seite fest und meldet sich wieder ab', () => {
  let hoerer: ((e: object) => void) | undefined;
  const flaeche = {
    addEventListener: (_: string, h: (e: object) => void) => (hoerer = h),
    removeEventListener: vi.fn(),
  };
  const gedreht: number[] = [];
  const ab = hoereRad(flaeche as unknown as HTMLElement, (n) => gedreht.push(n));
  const einmal = wieFirefox(eingabe.zeilenJeRaste, 48);
  hoerer!(einmal);
  expect(gedreht).toEqual([1]);
  expect(einmal.preventDefault).toHaveBeenCalled();
  // Mit Ctrl ist es Zoomen: festhalten, aber nicht drehen.
  const zoom = wieFirefox(eingabe.zeilenJeRaste, 48, true);
  hoerer!(zoom);
  expect(gedreht).toEqual([1]);
  expect(zoom.preventDefault).toHaveBeenCalled();
  ab();
  expect(flaeche.removeEventListener).toHaveBeenCalledWith('wheel', hoerer);
});

/** Die kennen nur die linke Taste. Knacken und Kurbeln gehören nicht hierher. */
const NUR_LINKS: Griffart[] = ['schnappen', 'schleichen', 'tragen', 'leuchten'];

test.each(NUR_LINKS)('%s: rechte Taste und Rad tun nichts, auch keinen Lärm', (art) => {
  const runde = new Runde(art, wuerfel(6));
  runde.schritt(500);
  runde.nimmEreignisse();
  for (const ort of [{ x: 5, y: 25 }, { x: 160, y: 99 }]) runde.drueckeRechts(ort);
  runde.drehe(3);
  runde.drehe(-3);
  expect(runde).toMatchObject({ laerm: 0, geklirrt: 0, stuecke: 0, punkte: 0 });
  expect(runde.nimmEreignisse().filter((e) => e.art !== 'los')).toEqual([]);
});
