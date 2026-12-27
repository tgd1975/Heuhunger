import type * as Phaser from 'phaser';
import ansicht from '../../daten/ansicht.json';
import { Kopf, schaupose, wechselpose } from './Kopf';

const ALLE_MS = 5200;

/** Muffin und Brownie schauen über den Rand einer Tafel. Muffin traut sich nicht immer ganz heraus. */
export class Zaungaeste {
  private zeit = 0;
  private readonly muffin: Kopf;
  private readonly brownie: Kopf;

  constructor(szene: Phaser.Scene, kanteY: number, x: { muffin: number; brownie: number }, private readonly wahl: { froh?: boolean; hoch?: number } = {}) {
    this.muffin = new Kopf(szene, x.muffin, kanteY).werde('muffin');
    this.brownie = new Kopf(szene, x.brownie, kanteY).werde('brownie');
  }

  aktualisiere(ms: number): void {
    this.zeit += ms;
    const { nasePixel, zaunPixel, schnupperMs, kauMs } = ansicht.kopf;
    const { froh = false, hoch = zaunPixel } = this.wahl;
    const scheu = !froh && this.zeit % ALLE_MS < ALLE_MS * 0.35;
    this.brownie.ruecke(hoch, ms / 2);
    this.muffin.ruecke(scheu ? nasePixel : hoch, ms / 2);
    const kaut = wechselpose(this.zeit, kauMs * 2, 'kauen', 'kauen2');
    this.brownie.zeige(froh ? kaut : schaupose(this.zeit));
    const nase = scheu || (!froh && this.muffin.hoch < nasePixel + 1);
    this.muffin.zeige(froh ? kaut : nase ? wechselpose(this.zeit, schnupperMs, 'nase', 'nase2') : schaupose(this.zeit + 900));
  }
}
