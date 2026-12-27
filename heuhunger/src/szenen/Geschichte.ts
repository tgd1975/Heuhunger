import * as Phaser from 'phaser';
import geschichten from '../../daten/texte/geschichten.json';
import { HOEHE, stelleAnsichtEin } from '../anzeige';
import { bild, hintergrundtextur, ladeGrundbilder, ladeWelt, richteBilderEin } from '../../../gemeinsam/grafik/bilder';
import { mitTasten, steuerung } from '../eingabe';
import { Figur } from '../../../gemeinsam/figuren/Figur';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { Erzaehltafel } from '../oberflaeche/Erzaehltafel';
import { merkeGesehen } from '../spielstand';
import { klick, starteMusik } from '../../../gemeinsam/ton';
import type { Wer } from '../welt/typen';
import { insLevel, type Geschichtsziel } from './wege';

interface Zeile {
  wer?: Wer;
  text: string;
  /** Diese Figur verlässt danach das Bild. */
  ab?: Wer;
}

const BODEN = HOEHE - 72;

/** Eine kurze Szene vor einem Level. Kommt beim ersten Mal, weiter geht es Zeile für Zeile. */
export class Geschichte extends Phaser.Scene {
  private name: Geschichtsziel['name'] = 'vorspann';
  private level = '';
  private nr = -1;
  private tafel!: Erzaehltafel;
  private figuren!: Record<Wer, Figur>;

  constructor() {
    super('geschichte');
  }

  init(ziel: Geschichtsziel & { nr?: number }): void {
    this.name = ziel.name;
    this.level = ziel.level;
    this.nr = (ziel.nr ?? 0) - 1;
  }

  preload(): void {
    ladeGrundbilder(this);
    ladeWelt(this, geschichten[this.name].welt);
  }

  create(): void {
    const { welt, musik } = geschichten[this.name];
    stelleAnsichtEin('menue', true);
    const breite = this.scale.width;
    const mitte = Math.round(breite / 2);
    richteBilderEin(this);
    starteMusik(musik);
    steuerung.leere();
    this.add.image(0, BODEN + 24, hintergrundtextur(this, welt)).setOrigin(0, 1);
    for (let x = 0; x < breite; x += 16) {
      for (const [nr, y] of [[0, BODEN], [1, BODEN + 16]]) {
        const { textur, teil } = bild(this, `kachel:${welt}:${nr}`);
        this.add.image(x, y, textur, teil).setOrigin(0);
      }
    }
    if ('raufe' in geschichten[this.name]) this.maleRaufe(mitte);
    this.figuren = {
      muffin: new Figur(this, 'muffin', mitte - 44, BODEN).setDepth(8),
      brownie: new Figur(this, 'brownie', mitte + 44, BODEN).setDepth(9).setFlipX(true),
    };
    this.tafel = new Erzaehltafel(this, () => this.ende());
    this.input.on('pointerup', () => this.weiter());
    this.weiter();

    // Beim Drehen des Handys ändert sich die Breite: neu aufbauen, an derselben Stelle.
    const ordne = (): void => {
      if (this.scale.width !== breite) this.scene.restart({ name: this.name, level: this.level, nr: this.nr });
    };
    this.game.events.on('ansicht', ordne);
    this.events.once('shutdown', () => this.game.events.off('ansicht', ordne));
  }

  update(): void {
    if (steuerung.nimm('zurueck') || steuerung.nimm('pause')) return this.ende();
    if (steuerung.nimmIrgendeine()) this.weiter();
  }

  private get zeilen(): Zeile[] {
    return geschichten[this.name].zeilen as Zeile[];
  }

  private weiter(): void {
    const vorher = this.zeilen[this.nr];
    if (vorher?.ab) void this.figuren[vorher.ab].geheZu(this.scale.width + 40, 150);
    this.nr++;
    const zeile = this.zeilen[this.nr];
    if (!zeile) return this.ende();
    if (this.nr > 0) klick();
    this.tafel.zeige(mitTasten(zeile.text), zeile.wer, `${this.nr + 1}/${this.zeilen.length}`);
    if (zeile.wer) this.rede(this.figuren[zeile.wer], zeile.wer);
  }

  /** Wer redet, hüpft kurz und pfeift. */
  private rede(figur: Figur, wer: Wer): void {
    figur.pfeif();
    figur.pose(wer === 'brownie' ? 'maennchen' : 'schnuppern');
    this.time.delayedCall(700, () => figur.active && figur.x < this.scale.width && figur.pose('stehen'));
  }

  private ende(): void {
    merkeGesehen(this.name);
    steuerung.leere();
    insLevel(this, this.level);
  }

  /** Die leere Heuraufe: nur Stäbe und zwei vergessene Halme. */
  private maleRaufe(m: number): void {
    const g = this.add.graphics().setDepth(5);
    g.fillStyle(FARBE.holzDunkel).fillRect(m - 20, BODEN - 40, 40, 3).fillRect(m - 16, BODEN - 12, 32, 3);
    for (let i = 0; i < 7; i++) g.fillRect(m - 18 + i * 6, BODEN - 38, 1, 27);
    g.fillRect(m - 16, BODEN - 10, 2, 10).fillRect(m + 14, BODEN - 10, 2, 10);
    g.fillStyle(FARBE.heu[1]).fillRect(m - 5, BODEN - 13, 5, 1).fillRect(m + 3, BODEN - 14, 4, 1);
  }
}
