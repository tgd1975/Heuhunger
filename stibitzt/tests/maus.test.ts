import { expect, test, vi } from 'vitest';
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
  expect(rasten(1, 2)).toBe(rastenHoechstens);
  expect(rasten(-1, 2)).toBe(-rastenHoechstens);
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
