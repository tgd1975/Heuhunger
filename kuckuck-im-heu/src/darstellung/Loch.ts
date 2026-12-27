import type * as Phaser from 'phaser';
import ansicht from '../../daten/ansicht.json';
import loecher from '../../daten/loecher.json';
import { neuesBild } from '../../../gemeinsam/grafik/bilder';
import { LEERTASTE, type Tastenangabe } from '../regeln/Satz';
import type { Gast, Taste } from '../regeln/typen';
import { texte } from '../texte';
import { Kopf, schaupose, wechselpose, type Pose } from './Kopf';
import { Schildchen } from './Schildchen';
import { Tastenkappe } from './Tastenkappe';

const K = ansicht.kopf;
/** Bis hierher reicht die obere Reihe. */
const OBEN = 80;

/** Ein Loch im Heu mit seiner Taste. Zeigt, was die Runde über seinen Gast sagt. */
export class Loch {
  readonly x: number;
  readonly y: number;
  readonly kappe: Tastenkappe;
  /** In der Mulde der Leertaste wird nicht nur geschaut: Wer Salat kriegt, hüpft heraus */
  readonly springt: boolean;
  readonly kante: number;
  private readonly kopf: Kopf;
  private readonly blatt: Phaser.GameObjects.Image;
  private readonly halten: Schildchen;
  private readonly fingerWeg: Schildchen;
  private nr = 0;
  private gast?: Gast;

  constructor(
    szene: Phaser.Scene,
    readonly taste: Taste,
    angabe: Tastenangabe,
    private readonly warntVorRoboter: boolean,
  ) {
    [this.x, this.y] = angabe.ort;
    this.springt = taste === LEERTASTE;
    this.kante = this.y + (this.springt ? loecher.mulde : loecher.loch).hoehe / 2 + 2;
    this.kopf = new Kopf(szene, this.x, this.kante);
    this.kappe = new Tastenkappe(szene, taste, angabe);
    this.blatt = neuesBild(szene, this.x + 1, this.y + 6, 'blatt').setOrigin(0, 0).setDepth(ansicht.ebenen.salat).setVisible(false);
    const schildY = this.springt ? this.y - 34 : this.y + (this.y < OBEN ? -25 : 44);
    this.halten = new Schildchen(szene, this.x, schildY, texte.halten, 0xfcd448).setDepth(ansicht.ebenen.schilder).setVisible(false);
    this.fingerWeg = new Schildchen(szene, this.x, schildY, texte.finger_weg).setDepth(ansicht.ebenen.schilder).setVisible(false);
  }

  /** `gast` ist, wer laut Runde gerade hier sitzt. */
  aktualisiere(ms: number, gast: Gast | undefined, lage: { gedrueckt: boolean; beschriftet: boolean }): void {
    if (gast && gast.nr !== this.nr) {
      this.nr = gast.nr;
      this.kopf.werde(gast.wer);
    }
    const satt = this.gast?.phase === 'mampft' || this.gast?.phase === 'saugt';
    if (gast) this.gast = gast;
    this.kopf.ruecke(!gast || gast.phase === 'geht' ? 0 : gast.phase === 'nase' ? K.nasePixel : K.vollPixel, ms);
    if (this.springt && gast?.phase === 'mampft') this.kopf.hoch = 0;
    this.kopf.zeige(gast ? this.pose(gast) : satt ? 'froh' : 'schauen');
    const wartet = gast?.phase === 'wartet';
    this.halten.setVisible(wartet);
    this.fingerWeg.setVisible(this.warntVorRoboter && gast?.wer === 'roboter' && gast.phase === 'da');
    this.zeigeBlatt(gast);
    this.kappe.aktualisiere(ms, { ...lage, halten: wartet, gehalten: gast?.phase === 'haelt' });
  }

  private pose(g: Gast): Pose {
    switch (g.phase) {
      case 'nase':
        return wechselpose(g.alter, K.schnupperMs, 'nase', 'nase2');
      case 'haelt':
      case 'mampft':
      case 'saugt':
        return wechselpose(g.rest, K.kauMs, 'kauen', 'kauen2');
      case 'geht':
        return g.gefuettert ? 'froh' : 'schauen';
      default:
        return schaupose(g.alter + g.nr * 400);
    }
  }

  /** Das lange Blatt wird vom freien Ende her kürzer. */
  private zeigeBlatt(g: Gast | undefined): void {
    const da = g?.blatt !== undefined && (g.phase === 'wartet' || g.phase === 'haelt');
    this.blatt.setVisible(da);
    if (!da) return;
    const { width, height } = this.blatt.frame;
    this.blatt.setCrop(0, 0, Math.max(1, Math.round(width * g.blatt!)), height);
  }
}
