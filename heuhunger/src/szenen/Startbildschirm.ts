import * as Phaser from 'phaser';
import d from '../../daten/startbildschirm.json';
import { BREITE, HOEHE, stelleAnsichtEin } from '../anzeige';
import { ladeGrundbilder } from '../../../gemeinsam/grafik/bilder';
import { steuerung } from '../eingabe';
import { Figur } from '../../../gemeinsam/figuren/Figur';
import { reihenfolge } from '../leveldaten';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { Meldung } from '../oberflaeche/Meldung';
import { Pixeltext } from '../../../gemeinsam/schrift/Pixeltext';
import { Rekordtafel } from '../oberflaeche/Rekordtafel';
import { beiTonwechsel, schalteTon } from '../oberflaeche/ton';
import { Tastentafel } from '../oberflaeche/Tastentafel';
import { istFrei, Schild } from '../oberflaeche/Schild';
import { t } from '../oberflaeche/texte';
import { zurAuswahl } from '../../../gemeinsam/rahmen/wege';
import { beendeRunde } from '../runde';
import { stand } from '../spielstand';
import { lesezeitMs } from '../../../gemeinsam/schrift/lesezeit';
import { klick, knabbere, starteMusik, weckeTon } from '../../../gemeinsam/ton';
import { insLevel, zumBeitritt, zumGarten, zurKarte } from './wege';
import { GRAFIK } from '../../../gemeinsam/grafik/pfad';

const LETZTER_BISS = 6;
/** Wer aus dem Spiel zurückkommt, muss nicht noch einmal wecken. */
let schonGeweckt = false;

/**
 * Titel aus Heu, Muffin unter der Brücke, Brownie auf dem Häuschen.
 * Bleibt die Eingabe aus, frisst Brownie das R, und Muffin holt sich den Rest.
 */
export class Startbildschirm extends Phaser.Scene {
  private muffin!: Figur;
  private brownie!: Figur;
  private rest!: Phaser.GameObjects.Sprite;
  private meldung!: Meldung;
  private schild?: Schild;
  private tafel?: Rekordtafel;
  private tasten?: Tastentafel;
  private wach = false;
  private bereit = false;
  private letzteEingabe = 0;

  constructor() {
    super('start');
  }

  init(): void {
    this.wach = this.bereit = false;
    this.schild = this.tafel = this.tasten = undefined;
  }

  preload(): void {
    Figur.lade(this);
    ladeGrundbilder(this);
    for (const bild of ['start-kulisse', 'start-vordergrund', 'start-schild']) {
      this.load.image(bild, `${GRAFIK}${bild}.png`);
    }
    for (const bild of ['start-titel', 'start-r']) {
      this.load.spritesheet(bild, `${GRAFIK}${bild}.png`, { frameWidth: 28, frameHeight: 36 });
    }
    this.load.spritesheet('heubueschel', `${GRAFIK}heubueschel.png`, { frameWidth: 28, frameHeight: 14 });
  }

  create(): void {
    stelleAnsichtEin('menue');
    starteMusik('start');
    steuerung.leere();
    this.add.image(0, 0, 'start-kulisse').setOrigin(0);
    const { x, y, abstand } = d.titel;
    for (let i = 0; i < 8; i++) this.add.sprite(x + i * abstand, y, 'start-titel', i).setOrigin(0);
    this.rest = this.add.sprite(x + 8 * abstand, y, 'start-r', 0).setOrigin(0);

    this.brownie = new Figur(this, 'brownie', d.brownie.startX, d.brownie.bodenY).setDepth(10);
    this.muffin = new Figur(this, 'muffin', d.muffin.x, d.muffin.y).setDepth(11).pose('kriechen');
    this.add.image(0, 0, 'start-vordergrund').setOrigin(0).setDepth(20);
    const version = new Pixeltext(this, 0, HOEHE - 9, __VERSION__, FARBE.gesperrt).setDepth(21);
    version.setX(BREITE - version.breite - 9);
    this.machStreichelbar(this.muffin);
    this.machStreichelbar(this.brownie);

    this.meldung = new Meldung(this, 96);
    this.meldung.zeige(t(steuerung.letztes === 'touch' ? 'tippen' : 'taste'));

    this.events.once('shutdown', beiTonwechsel(() => this.schild?.zeichne()));
    if (schonGeweckt) this.beiEingabe();
    this.input.keyboard?.on('keydown', (e: KeyboardEvent) => !(e.ctrlKey || e.metaKey || e.altKey) && this.beiEingabe());
    this.input.on('pointerdown', () => this.beiEingabe());
    this.input.on('pointermove', () => (this.letzteEingabe = this.time.now));
  }

  update(): void {
    this.fragSteuerung();
    if (this.bereit && !this.tafel && !this.tasten && this.time.now - this.letzteEingabe > d.leerlaufMs) void this.nasche();
  }

  // --- Eingabe ---------------------------------------------------------------

  /** Liefert true, wenn die Eingabe das Spiel erst geweckt hat. */
  private beiEingabe(): boolean {
    this.letzteEingabe = this.time.now;
    if (this.wach) return false;
    this.wach = schonGeweckt = true;
    weckeTon();
    void this.begruesse();
    return true;
  }

  private fragSteuerung(): void {
    const { schild } = this;
    if (!this.wach || !schild || this.tafel || this.tasten) {
      if (this.tafel && steuerung.nimm('links')) this.tafel.blaettere(-1);
      if (this.tafel && steuerung.nimm('rechts')) this.tafel.blaettere(1);
      if (this.tafel && (steuerung.nimm('hoch') || steuerung.nimm('runter'))) this.tafel.wechsleListe();
      if (!steuerung.nimmIrgendeine() || this.beiEingabe()) return;
      if (this.tafel || this.tasten) this.schliesseTafel();
      return;
    }
    if (steuerung.nimm('hoch')) schild.bewege(-1, () => this.beiWechsel());
    if (steuerung.nimm('runter')) schild.bewege(1, () => this.beiWechsel());
    if (steuerung.nimm('ok')) this.waehle(schild.gewaehlt);
    else if (steuerung.nimm('zurueck')) zurAuswahl();
    steuerung.nimmIrgendeine();
  }

  private beiWechsel(): void {
    this.letzteEingabe = this.time.now;
    klick();
  }

  private waehle(punkt: { id: string; gesperrt?: string }): void {
    if (this.tafel || this.tasten) return;
    if (!istFrei(punkt.id) && punkt.gesperrt) {
      const grund = t(punkt.gesperrt);
      return this.meldung.zeige(grund, lesezeitMs(grund));
    }
    if (['spielen', 'garten'].includes(punkt.id)) beendeRunde();
    switch (punkt.id) {
      case 'spielen':
        // Wer noch nie gespielt hat, landet ohne Umweg im ersten Level.
        if (stand.geschafft.length) zurKarte(this);
        else insLevel(this, reihenfolge.geschichte[0]);
        break;
      case 'zuzweit':
        zumBeitritt(this);
        break;
      case 'garten':
        zumGarten(this);
        break;
      case 'rekorde':
        // Erst nach dem laufenden Klick öffnen, sonst schließt derselbe Klick sie wieder.
        this.time.delayedCall(0, () => {
          this.schild?.setVisible(false);
          this.meldung.setVisible(false);
          this.tafel = new Rekordtafel(this, () => this.schliesseTafel());
        });
        break;
      case 'tasten':
        this.time.delayedCall(0, () => {
          this.tasten = new Tastentafel(this, () => this.schliesseTafel());
        });
        break;
      case 'ton':
        schalteTon();
        this.schild?.zeichne();
        klick();
        break;
    }
  }

  private schliesseTafel(): void {
    this.tafel?.destroy();
    this.tasten?.tafel.destroy();
    this.tafel = this.tasten = undefined;
    this.schild?.setVisible(true);
    klick();
  }

  private machStreichelbar(figur: Figur): void {
    figur.setInteractive({ cursor: 'pointer' });
    figur.on('pointerdown', () => {
      if (!this.bereit) return;
      this.bereit = false;
      figur.pfeif();
      const pose = figur === this.muffin ? 'kriechen' : 'stehen';
      void (figur === this.muffin ? this.warte(500) : figur.popcorne()).then(() => {
        figur.pose(pose);
        this.bereit = true;
      });
    });
  }

  // --- Ablauf ----------------------------------------------------------------

  private async begruesse(): Promise<void> {
    this.meldung.setVisible(false);
    this.muffin.pfeif();
    this.pfiffStriche(this.muffin.x + 26, 130, 1);
    await this.warte(350);
    this.brownie.pfeif();
    this.pfiffStriche(BREITE - 10, 122, -1);

    this.schild = new Schild(this, (p) => this.waehle(p), () => this.beiWechsel());
    this.schild.setDepth(5).setY(-100);
    this.tweens.add({ targets: this.schild, y: d.menue.y, duration: 450, ease: 'Bounce.easeOut' });

    await this.brownie.geheZu(d.brownie.absprungX, d.brownie.tempo);
    await this.brownie.springeNach(d.brownie.dachX, d.brownie.dachY, 22, 500);
    this.brownie.pose('schnuppern').setFlipX(false);
    await this.warte(700);
    this.brownie.pose('stehen');
    this.bereit = true;
  }

  private async nasche(): Promise<void> {
    this.bereit = false;
    this.brownie.setFlipX(false).setX(d.brownie.knabberX).pose('maennchen');
    for (let biss = 1; biss <= LETZTER_BISS; biss++) {
      await this.warte(d.bissMs);
      this.rest.setFrame(biss);
      this.brownie.setY(d.brownie.dachY - 1);
      this.time.delayedCall(120, () => this.brownie.setY(d.brownie.dachY));
      this.halme(this.rest.x + 12, this.rest.y + 24);
      knabbere();
    }
    this.brownie.setX(d.brownie.dachX).pose('stehen').setFlipX(true);

    const bueschel = this.add.sprite(d.brownie.knabberX + 14, 50, 'heubueschel', 0).setOrigin(0.5, 1).setDepth(12);
    await this.fallen(bueschel, d.bueschel.x, d.bueschel.y);
    await this.muffin.geheZu(d.bueschel.x - 30, d.muffin.tempo, 'kriechen');
    for (const bild of [0, 1]) {
      this.muffin.pose('schnuppern');
      bueschel.setFrame(bild);
      knabbere();
      await this.warte(450);
    }
    bueschel.destroy();
    await Promise.all([this.brownie.popcorne(), this.muffin.geheZu(d.muffin.x, d.muffin.tempo, 'kriechen')]);
    this.muffin.setFlipX(false);
    this.brownie.pose('stehen').setFlipX(false);

    for (let bild = LETZTER_BISS - 1; bild >= 0; bild--) {
      await this.warte(d.nachwachsenMs);
      this.rest.setFrame(bild);
    }
    this.letzteEingabe = this.time.now;
    this.bereit = true;
  }

  // --- Kleinigkeiten ---------------------------------------------------------

  private warte(ms: number): Promise<void> {
    return new Promise((fertig) => this.time.delayedCall(ms, fertig));
  }

  private fallen(objekt: Phaser.GameObjects.Sprite, x: number, y: number): Promise<void> {
    return new Promise((fertig) => {
      this.tweens.add({ targets: objekt, y, duration: 600, ease: 'Quad.easeIn', onComplete: () => fertig() });
      this.tweens.add({ targets: objekt, x, duration: 600 });
    });
  }

  private halme(x: number, y: number): void {
    for (let i = 0; i < 5; i++) {
      const halm = this.add
        .rectangle(x + Phaser.Math.Between(-10, 10), y, Phaser.Math.Between(2, 4), 1, FARBE.heu[i])
        .setDepth(15);
      this.tweens.add({
        targets: halm,
        y: Phaser.Math.Between(HOEHE - 28, HOEHE - 6),
        x: halm.x + Phaser.Math.Between(-8, 8),
        duration: Phaser.Math.Between(900, 1400),
        onComplete: () => halm.destroy(),
      });
    }
  }

  private pfiffStriche(x: number, y: number, richtung: 1 | -1): void {
    const g = this.add.graphics().setDepth(30).fillStyle(FARBE.hell);
    for (let i = 2; i < 6; i++) g.fillRect(x, y - i, 1, 1).fillRect(x + i * richtung, y - i, 1, 1).fillRect(x + i * richtung, y, 1, 1);
    this.time.delayedCall(450, () => g.destroy());
  }
}
