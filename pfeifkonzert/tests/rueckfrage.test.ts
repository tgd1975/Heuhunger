import type * as Phaser from 'phaser';
import { describe, expect, it, vi } from 'vitest';
import { frage } from '../src/oberflaeche/Rueckfrage';

const tafeln: { tiefe: number }[] = [];
const felder: { tue: () => void }[] = [];

vi.mock('../../gemeinsam/oberflaeche/Holztafel', () => ({
  Holztafel: class {
    tiefe = 900;
    constructor() {
      tafeln.push(this);
    }
    setDepth(t: number): void {
      this.tiefe = t;
    }
    schreibe(): { zentriere(): void } {
      return { zentriere: () => {} };
    }
    destroy(): void {}
  },
}));
vi.mock('../../gemeinsam/oberflaeche/Auswahl', () => ({
  Auswahl: class {
    constructor(_tafel: unknown, punkte: { tue: () => void }[]) {
      felder.push(...punkte);
    }
  },
}));

describe('Rückfrage', () => {
  it('fängt jeden Klick daneben ab, bis man geantwortet hat', () => {
    const sperre = { b: 0, h: 0, tiefe: 0, faengt: false, weg: false };
    const zone = {
      setOrigin: () => zone,
      setScrollFactor: () => zone,
      setDepth: (t: number) => ((sperre.tiefe = t), zone),
      setInteractive: () => ((sperre.faengt = true), zone),
      destroy: () => (sperre.weg = true),
    };
    const szene = {
      scale: { width: 320, height: 180 },
      add: { zone: (_x: number, _y: number, b: number, h: number) => (Object.assign(sperre, { b, h }), zone) },
    } as unknown as Phaser.Scene;
    const nein = vi.fn();
    frage(szene, ['WIRKLICH?'], 'JA', { ja: () => {}, nein });
    expect(sperre).toMatchObject({ b: 320, h: 180, faengt: true, weg: false });
    // Über den Knöpfen am Brett darunter, aber unter der Rückfrage selbst.
    expect(sperre.tiefe).toBeGreaterThan(900);
    expect(sperre.tiefe).toBeLessThan(tafeln[0].tiefe);
    felder[0].tue();
    expect(nein).toHaveBeenCalled();
    expect(sperre.weg).toBe(true);
  });
});
