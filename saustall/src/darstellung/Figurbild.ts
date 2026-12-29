import type * as Phaser from 'phaser';
import { Pixeltext } from '../../../gemeinsam/schrift/Pixeltext';
import { posenbild, type Pose } from '../../../gemeinsam/figuren/posen';
import { ANSICHT, EBENE } from '../ansicht';
import { Doppelrand } from './Doppelt';
import { dingbild } from '../grafik';
import { zappeltSchon } from '../welt/Einzelsocke';
import type { Spielfigur } from '../welt/Spielfigur';
import { WERTE } from '../welt/werte';

const { korb: A } = ANSICHT;
const { korb: K, maennchen } = WERTE;

/** Was neben einem Ding im Korb steht, das doppelt zählt: Rand, Funkeln und „2X“. */
interface Marke {
  rand: Doppelrand;
  schild: Phaser.GameObjects.Graphics;
  wort: Pixeltext;
}

/** Eine Figur mit Korb am Rücken und allem, was darin steckt. */
export class Figurbild {
  private readonly bild: Phaser.GameObjects.Sprite;
  private readonly hinten: Phaser.GameObjects.Image;
  private readonly vorne: Phaser.GameObjects.Image;
  private readonly stapel: Phaser.GameObjects.Image[];
  private readonly marken: Marke[];
  private readonly tiefe: number;
  private breit = 1;
  private hoch = 1;
  private weg = 0;
  private frisst = 0;
  /** Der Stapel schwankt der Bewegung hinterher. */
  private neigung = 0;

  constructor(
    szene: Phaser.Scene,
    readonly figur: Spielfigur,
    /** Teilen sich zwei ein Zimmer, steht die zweite samt Korb vor der ersten. */
    platz = 0,
  ) {
    const e = (this.tiefe = EBENE.figuren + platz * 2.9);
    this.hinten = szene.add.image(0, 0, 'saustall-korb', 0).setOrigin(0.5, 1).setDepth(e);
    this.bild = szene.add.sprite(0, 0, figur.wer).setOrigin(0.5, 1).setDepth(e + 1);
    this.stapel = Array.from({ length: K.platz }, (_, i) => szene.add.image(0, 0, 'saustall-dinge', 0).setOrigin(0.5, 1).setDepth(e + 2 + i * 0.1));
    this.vorne = szene.add.image(0, 0, 'saustall-korb', 1).setOrigin(0.5, 1).setDepth(e + 3);
    this.marken = Array.from({ length: K.platz }, () => {
      const schild = szene.add.graphics().setDepth(e + 3.1);
      schild.fillStyle(0x4a2e1c).fillRect(-1, -1, 13, 9);
      return { rand: new Doppelrand(szene), schild, wort: new Pixeltext(szene, 0, 0, '2X', 0xffd860).setDepth(e + 3.2) };
    });
  }

  strecke(anlass: 'springen' | 'landen' | 'fangen'): void {
    [this.breit, this.hoch] = ANSICHT.streckung[anlass];
  }

  friss(): void {
    this.frisst = 18;
  }

  /** `ende`: Freude oder Schreck bei der Kontrolle */
  zeichne(zeit: number, ende?: 'jubelt' | 'erschrickt'): void {
    const { figur: f, bild } = this;
    const q = ANSICHT.streckung.rueckkehr;
    this.breit = 1 + (this.breit - 1) * q;
    this.hoch = 1 + (this.hoch - 1) * q;
    if (this.frisst > 0) this.frisst--;
    this.neigung += (-f.vx * A.schwankt - this.neigung) * 0.18;
    const x = Math.round(f.x);
    const y = Math.round(f.y) - (ende === 'jubelt' ? Math.round(Math.abs(Math.sin(zeit * 0.15)) * 7) : 0);
    bild.setFrame(posenbild(ende === 'jubelt' ? 'popcornen' : ende === 'erschrickt' || f.schreck ? 'schreck' : this.pose())).setFlipX(f.blick < 0);
    // Kurz nach dem Umkippen blinkt die Figur: Jetzt wirft sie nichts um.
    bild.setAlpha(!ende && f.schutz > 0 && !f.schreck && zeit % (2 * ANSICHT.stoerer.blinkt) < ANSICHT.stoerer.blinkt ? 0.45 : 1);
    bild.setScale(this.breit, this.hoch).setPosition(x, y);
    // Nach einem Leckerli glänzt das Fell ab und zu.
    bild.setTint(f.flott > 0 && zeit % 14 < 5 ? 0xfff0a0 : 0xffffff);
    const oben = f.tief ? K.tiefer : f.maennchen ? -maennchen.hoeher : 0;
    const wippt = Math.abs(f.vx) > 0.3 && f.amBoden && zeit % 12 < 6 ? 1 : 0;
    const rand = y - A.hoch + oben + wippt;
    this.hinten.setPosition(x, rand);
    this.vorne.setPosition(x, rand);
    this.stapel.forEach((d, i) => {
      const drin = f.korb[i];
      // Gleich hupft sie: Die Einzelsocke strampelt, auch mitten im Stapel.
      const { weite, takt } = ANSICHT.zappelt;
      const strampelt = drin && zappeltSchon(drin) ? (zeit % takt < takt / 2 ? weite : -weite) : 0;
      const [dx, dy] = [Math.round(x + this.neigung * i) + strampelt, y - A.erstes - i * K.jeDing + oben + wippt - (strampelt > 0 ? 1 : 0)];
      d.setVisible(!!drin);
      if (drin) d.setFrame(dingbild(drin.was)).setPosition(dx, dy);
      this.markiere(this.marken[i], drin?.doppelt ? drin.was : undefined, dx, dy, this.tiefe + 2 + i * 0.1, zeit);
    });
  }

  private markiere({ rand, schild, wort }: Marke, was: string | undefined, x: number, y: number, tiefe: number, zeit: number): void {
    schild.setVisible(!!was);
    wort.setVisible(!!was);
    if (!was) return rand.zeige(false);
    rand.zeichne(was, x, y, tiefe, zeit);
    // Auf der Seite, von der die Figur wegschaut.
    const links = this.figur.blick > 0 ? x - 21 : x + 10;
    schild.setPosition(links, y - 11);
    wort.setPosition(links, y - 11);
  }

  private pose(): Pose {
    const f = this.figur;
    if (f.tief) {
      if (f.wer === 'brownie') return 'schnuppern';
      this.weg += Math.abs(f.vx);
      return Math.floor(this.weg / ANSICHT.laufTakt) % 2 ? 'kriechen2' : 'kriechen';
    }
    if (!f.amBoden) return f.flott ? 'popcornen' : 'springen';
    if (Math.abs(f.vx) > 0.15) {
      this.weg += Math.abs(f.vx);
      return (['laufen', 'stehen', 'laufen2', 'stehen'] as const)[Math.floor(this.weg / ANSICHT.laufTakt) % 4];
    }
    if (this.frisst) return 'fressen';
    return f.maennchen ? 'maennchen' : 'stehen';
  }
}
