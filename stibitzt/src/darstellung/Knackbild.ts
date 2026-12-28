import type * as Phaser from 'phaser';
import ansicht from '../../daten/ansicht.json';
import knacken from '../../daten/arten/knacken.json';
import bilder from '../../daten/bilder.json';
import { neuesBild } from '../../../gemeinsam/grafik/bilder';
import { geraeusch } from '../../../gemeinsam/ton';
import type { Behaelter, Knacken } from '../regeln/Knacken';
import type { Ereignis } from '../regeln/typen';
import { Ablage } from './Ablage';
import type { Griffbild } from './Griffbild';

const E = ansicht.ebenen;
const B = knacken.bild;
const SCHATTEN = 0x14162c;

/** Das Bild im Bogen: erst beide Größen, je zu und offen. */
function bildnr(klein: boolean, offen: boolean): number {
  return (klein ? 2 : 0) + (offen ? 1 : 0);
}

/** Dose oder Lade am Tisch, darüber die Hilfsmaus. Beim Aufgehen hüpft das Gemüse heraus. */
export class Knackbild implements Griffbild {
  private stand?: Behaelter;
  private bild?: Phaser.GameObjects.Image;
  private readonly maus: Phaser.GameObjects.Image;
  private readonly schatten: Phaser.GameObjects.Graphics;
  private readonly ablage: Ablage;
  private zeit = 0;
  /** Nach dem ersten Klick gibt die Dose kurz nach */
  private gedrueckt = 0;

  constructor(
    private readonly szene: Phaser.Scene,
    private readonly griff: Knacken,
  ) {
    this.ablage = new Ablage(szene);
    this.schatten = this.ablage.lege(szene.add.graphics()).setDepth(E.gasse);
    this.maus = this.ablage.lege(szene.add.image(0, 0, 'stibitzt-hilfsmaus')).setDepth(E.gaeste).setVisible(false);
  }

  aktualisiere(ms: number): void {
    this.zeit += ms;
    this.gedrueckt = Math.max(0, this.gedrueckt - ms);
    const z = this.griff.behaelter;
    if (z !== this.stand) this.stelleHin(z);
    this.schatten.clear();
    this.maus.setVisible(false);
    if (!z || !this.bild) return;
    // Kurz bevor er verschwindet, wird er blass. Wer mitten im Doppelklick ist, sieht die Dose bis zum Schluss.
    const rest = this.griff.begonnen ? 1 : Math.min(1, Math.max(0, z.bleibt - z.alter) / B.gehtMs);
    const faellt = Math.max(0, 1 - z.alter / B.plumpsMs) * B.plumpsHoch;
    this.bild.setPosition(z.x, Math.round(z.y - faellt) + (this.gedrueckt ? 1 : 0)).setAlpha(rest);
    this.schatten.fillStyle(SCHATTEN, 0.45 * rest).fillEllipse(z.x, z.y + z.h / 2 + 1, z.b + 4, 7);
    if (this.griff.hilfe) this.zeigeMaus(z, rest);
  }

  reagiere(e: Ereignis): void {
    if (e.art === 'los') this.gedrueckt = B.gedruecktMs;
    if (e.art === 'gelungen') this.springAuf();
  }

  raeume(): void {
    this.ablage.raeume();
  }

  private stelleHin(z: Behaelter | undefined): void {
    this.bild?.destroy();
    this.bild = z && this.ablage.lege(this.szene.add.image(z.x, z.y, `stibitzt-${z.art}`, bildnr(z.klein, false))).setDepth(E.beute);
    this.stand = z;
  }

  private zeigeMaus(z: Behaelter, rest: number): void {
    const y = z.y - z.h / 2 - B.mausAbstand - bilder.hilfsmaus.hoehe / 2;
    const taste = z.art === 'lade' ? 'rechts' : this.blinkt() ? 'links' : 'aus';
    this.maus.setPosition(z.x, Math.round(y)).setFrame(bilder.hilfsmaus.bilder.indexOf(taste)).setAlpha(rest).setVisible(true);
  }

  /** Zweimal kurz hintereinander, dann Pause: ein Doppelklick. */
  private blinkt(): boolean {
    const t = this.zeit % (B.blinkMs * 3 + B.blinkPauseMs);
    return t < B.blinkMs || (t >= B.blinkMs * 2 && t < B.blinkMs * 3);
  }

  /** Deckel oder Lade auf, das Gemüse hüpft heraus, dann ist alles weg. */
  private springAuf(): void {
    const { bild, stand: z, szene } = this;
    if (!bild || !z) return;
    this.bild = undefined;
    this.stand = undefined;
    geraeusch(`${z.art}_auf`);
    bild.setFrame(bildnr(z.klein, true)).setPosition(z.x, z.y).setAlpha(1);
    // Im Bogen zur Seite, zur Bildmitte hin: Oben steigen gerade die Punkte auf.
    const daneben = z.x + (z.x < szene.scale.width / 2 ? 1 : -1) * (z.b / 2 + B.hupfWeit);
    const gemuese = this.ablage.lege(neuesBild(szene, z.x, z.y, z.bild)).setDepth(E.getragen);
    szene.tweens.add({ targets: gemuese, x: daneben, duration: B.hupfMs * 2 });
    szene.tweens.add({ targets: gemuese, y: z.y - B.hupf, duration: B.hupfMs, ease: 'Quad.easeOut', yoyo: true });
    const weg = { targets: [bild, gemuese], alpha: 0, delay: B.hupfMs * 2, duration: B.wegMs };
    szene.tweens.add({ ...weg, onComplete: () => [bild, gemuese].forEach((o) => o.destroy()) });
  }
}
