import type * as Phaser from 'phaser';
import ansicht from '../../daten/ansicht.json';
import { Kopf, schaupose, wechselpose } from './Kopf';

const ALLE_MS = 5200;

/** Muffin und Brownie schauen über den Rand einer Tafel. Muffin traut sich nicht immer ganz heraus. */
export class Zaungaeste {
  private zeit = 0;
  private readonly muffin: Kopf;
  private readonly brownie: Kopf;

  constructor(szene: Phaser.Scene, kanteY: number, x: { muffin: number; brownie: number }, private readonly froh = false) {
    this.muffin = new Kopf(szene, x.muffin, kanteY).werde('muffin');
    this.brownie = new Kopf(szene, x.brownie, kanteY).werde('brownie');
  }

  aktualisiere(ms: number): void {
    this.zeit += ms;
    const { nasePixel, vollPixel, schnupperMs, kauMs } = ansicht.kopf;
    const scheu = !this.froh && this.zeit % ALLE_MS < ALLE_MS * 0.35;
    this.brownie.ruecke(vollPixel - 5, ms / 2);
    this.muffin.ruecke(scheu ? nasePixel : vollPixel - 5, ms / 2);
    const kaut = wechselpose(this.zeit, kauMs * 2, 'kauen', 'kauen2');
    this.brownie.zeige(this.froh ? kaut : schaupose(this.zeit));
    const nase = scheu || (!this.froh && this.muffin.hoch < nasePixel + 1);
    this.muffin.zeige(this.froh ? kaut : nase ? wechselpose(this.zeit, schnupperMs, 'nase', 'nase2') : schaupose(this.zeit + 900));
  }
}
