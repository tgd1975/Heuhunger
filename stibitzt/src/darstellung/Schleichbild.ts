import type * as Phaser from 'phaser';
import ansicht from '../../daten/ansicht.json';
import schleichen from '../../daten/arten/schleichen.json';
import { neuesBild } from '../../../gemeinsam/grafik/bilder';
import type { Schleichen } from '../regeln/Schleichen';
import type { Ereignis } from '../regeln/typen';
import { Ablage } from './Ablage';
import { Geschirr } from './Geschirr';
import type { Griffbild } from './Griffbild';

const GASSE = Number(ansicht.gassenfarbe);
const LICHT = Number(ansicht.lichtFarbe);
const BROESEL_ALLE = 9;

/** Die Gasse zwischen den Gläsern, eine Bröselspur zum Gemüse und der Kreis, bei dem es losgeht. */
export class Schleichbild implements Griffbild {
  private nr = 0;
  private zeit = 0;
  private readonly boden: Phaser.GameObjects.Graphics;
  private readonly spur: Phaser.GameObjects.Graphics;
  private readonly geschirr: Geschirr;
  private readonly ablage: Ablage;
  private beute?: Phaser.GameObjects.Image;

  constructor(
    private readonly szene: Phaser.Scene,
    private readonly griff: Schleichen,
  ) {
    this.ablage = new Ablage(szene);
    this.boden = this.ablage.lege(szene.add.graphics()).setDepth(ansicht.ebenen.gasse);
    this.spur = this.ablage.lege(szene.add.graphics()).setDepth(ansicht.ebenen.gasse + 1);
    this.geschirr = new Geschirr(szene, this.ablage);
  }

  aktualisiere(ms: number): void {
    this.zeit += ms;
    if (this.griff.nr !== this.nr) this.deckeAuf();
    const { strecke, s, aktiv, marke } = this.griff;
    this.spur.clear().fillStyle(LICHT);
    for (let weit = Math.ceil((s + 6) / BROESEL_ALLE) * BROESEL_ALLE; weit < strecke.laenge - 12; weit += BROESEL_ALLE) {
      const p = strecke.punkt(weit);
      this.spur.fillRect(Math.round(p.x), Math.round(p.y), 2, 2);
    }
    if (aktiv) return;
    const puls = Math.sin(this.zeit / 160);
    this.spur.fillStyle(LICHT, 0.35 + puls * 0.12).fillCircle(marke.x, marke.y, schleichen.einstieg);
    this.spur.lineStyle(1, LICHT).strokeCircle(marke.x, marke.y, schleichen.einstieg + 1 + puls);
  }

  reagiere(e: Ereignis): void {
    if (e.art === 'klirr') this.geschirr.wackle({ x: Math.round(e.ort.x), y: Math.round(e.ort.y) });
  }

  raeume(): void {
    this.ablage.raeume();
  }

  private deckeAuf(): void {
    const { strecke, bild, nr } = this.griff;
    this.nr = nr;
    this.geschirr.stelle(strecke.glaeser);
    this.boden.clear().fillStyle(GASSE);
    for (const p of strecke.punkte) this.boden.fillCircle(p.x, p.y, strecke.halb);
    this.beute?.destroy();
    this.beute = this.ablage.lege(neuesBild(this.szene, strecke.ende.x, strecke.ende.y, bild)).setDepth(ansicht.ebenen.beute);
  }
}
