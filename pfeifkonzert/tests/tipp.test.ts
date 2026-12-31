import { describe, expect, it, vi } from 'vitest';
import { ganzerTipp, NachDemLoslassen, type Zeigerquelle } from '../src/eingabe/tipp';

/** Eine Szene, auf die man drücken und von der man loslassen kann */
function szene(): { quelle: Zeigerquelle; druecke(): void; lasse(): void } {
  const horcher: Partial<Record<'pointerdown' | 'pointerup', () => void>> = {};
  return {
    quelle: { on: (art, tue) => (horcher[art] = tue) },
    druecke: () => horcher.pointerdown?.(),
    lasse: () => horcher.pointerup?.(),
  };
}

describe('Tippen über einen Szenenwechsel', () => {
  it('zählt erst beim Loslassen, und nur, wenn er auch hier angefangen hat', () => {
    const tue = vi.fn();
    const s = szene();
    ganzerTipp(s.quelle, tue);
    // Das Loslassen vom letzten Gesprächstipp kommt noch hier an.
    s.lasse();
    expect(tue).not.toHaveBeenCalled();
    s.druecke();
    expect(tue).not.toHaveBeenCalled();
    s.lasse();
    expect(tue).toHaveBeenCalledTimes(1);
    s.lasse();
    expect(tue).toHaveBeenCalledTimes(1);
  });

  it('wechselt erst, wenn kein Finger mehr auf dem Bild liegt, und dann einmal', () => {
    const tue = vi.fn();
    const wechsel = new NachDemLoslassen();
    wechsel.pruefe(false);
    wechsel.merke(tue);
    wechsel.pruefe(true);
    expect(tue).not.toHaveBeenCalled();
    wechsel.pruefe(false);
    wechsel.pruefe(false);
    expect(tue).toHaveBeenCalledTimes(1);
  });
});
