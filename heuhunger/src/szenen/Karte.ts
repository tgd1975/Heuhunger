import * as Phaser from 'phaser';
import daten from '../../daten/welten.json';
import { stelleAnsichtEin } from '../anzeige';
import { bild, hintergrundtextur, kacheltextur, ladeGrundbilder, ladeWelt, neuesBild, richteBilderEin } from '../../../gemeinsam/grafik/bilder';
import { steuerung } from '../eingabe';
import { alleLevel, istGarten, platzVon } from '../leveldaten';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { Levelinfo } from '../oberflaeche/Levelinfo';
import { Pixeltext } from '../../../gemeinsam/schrift/Pixeltext';
import { t } from '../oberflaeche/texte';
import { KEINE, stand } from '../spielstand';
import { imModus, naechstesOffeneZuZweit } from '../zugang';
import { klick, starteMusik } from '../../../gemeinsam/ton';
import { gartenkarte, weltkarte, type Feld, type Station } from './kartenstationen';
import { insLevel, zumStart, zurKarte, type Kartenziel } from './wege';

const { y: Y, h: H } = daten.feld;
const BODEN = 16;

/** Levelauswahl: eine Heuspur durch die vier Welten, oder die Beete im Garten. */
export class Karte extends Phaser.Scene {
  private stationen: Station[] = [];
  private felder: Feld[] = [];
  private gartenansicht = false;
  private auswahl = 0;
  private info!: Levelinfo;
  private zeiger!: Phaser.GameObjects.Image;

  constructor() {
    super('karte');
  }

  init(ziel: Kartenziel): void {
    this.gartenansicht = ziel.garten ?? false;
    ({ stationen: this.stationen, felder: this.felder } = this.gartenansicht ? gartenkarte() : weltkarte());
    const wunsch = ziel.level === undefined ? naechstesOffeneZuZweit() : imModus(ziel.level);
    const gewollt = this.stationen.findIndex((s) => s.id === wunsch);
    // Sonst steht der Zeiger im Garten beim ersten Beet, auf der Heuspur beim neuesten freien Level.
    const letztes = this.stationen.reduce((n, s, i) => (s.frei && !istGarten(s.id) ? i : n), 0);
    this.auswahl = gewollt >= 0 ? gewollt : this.gartenansicht ? 1 : letztes;
  }

  preload(): void {
    ladeGrundbilder(this);
    for (const f of this.felder) ladeWelt(this, f.welt);
  }

  create(): void {
    stelleAnsichtEin('menue');
    richteBilderEin(this);
    starteMusik(this.gartenansicht ? 'garten' : 'start');
    steuerung.leere();
    this.felder.forEach((f) => this.maleFeld(f));
    this.maleSpur();
    this.stationen.forEach((s, i) => this.maleStation(s, i));
    this.zeiger = neuesBild(this, 0, 0, 'kopf_muffin').setOrigin(0.5, 1).setDepth(20);
    this.info = new Levelinfo(this, () => this.zurueck(), () => this.los());
    this.waehle(this.auswahl, false);
  }

  update(zeit: number): void {
    if (steuerung.nimm('links') || steuerung.nimm('runter')) this.schritt(-1);
    if (steuerung.nimm('rechts') || steuerung.nimm('hoch')) this.schritt(1);
    const ok = steuerung.nimm('ok');
    const zurueck = steuerung.nimm('zurueck');
    steuerung.nimmIrgendeine();
    const s = this.stationen[this.auswahl];
    this.zeiger.setPosition(s.x, s.y - 7 + Math.round(Math.sin(zeit / 160)));
    if (ok) this.los();
    else if (zurueck) this.zurueck();
  }

  // --- Auswahl ---------------------------------------------------------------------

  private schritt(weite: number): void {
    const n = this.auswahl + weite;
    if (n >= 0 && n < this.stationen.length) this.waehle(n);
  }

  private waehle(nr: number, hoerbar = true): void {
    if (hoerbar && nr !== this.auswahl) klick();
    this.auswahl = nr;
    const s = this.stationen[nr];
    const wer = alleLevel.get(s.id)?.figuren[0] ?? 'brownie';
    const { textur, teil } = bild(this, `kopf_${wer}`);
    this.zeiger.setTexture(textur, teil);
    this.info.zeige(s);
  }

  private los(): void {
    const s = this.stationen[this.auswahl];
    if (!s.frei || (!s.tor && !alleLevel.has(s.id))) {
      this.tweens.add({ targets: this.zeiger, angle: { from: -8, to: 0 }, duration: 160 });
      return klick();
    }
    klick();
    if (!s.tor) insLevel(this, s.id);
    else zurKarte(this);
  }

  private zurueck(): void {
    klick();
    zumStart(this);
  }

  // --- Bild --------------------------------------------------------------------------

  private maleFeld(f: Feld): void {
    const hinten = this.add.image(f.x, Y, hintergrundtextur(this, f.welt)).setOrigin(0);
    // Den unteren Teil des Hintergrunds zeigen, dort ist am meisten los.
    const oben = Math.max(0, hinten.height - H - 24);
    const links = Math.min(60, Math.max(0, hinten.width - f.b));
    hinten.setCrop(links, oben, f.b, H).setPosition(f.x - links, Y - oben);
    const kacheln = kacheltextur(this, f.welt);
    this.add.tileSprite(f.x, Y + H - BODEN, f.b, BODEN, this.einzelkachel(kacheln)).setOrigin(0);
    const rahmen = this.add.graphics().setDepth(2);
    if (!f.frei) rahmen.fillStyle(FARBE.dunkel, 0.6).fillRect(f.x, Y, f.b, H);
    rahmen.lineStyle(1, FARBE.holzDunkel).strokeRect(f.x + 0.5, Y + 0.5, f.b - 1, H - 1);
    rahmen.fillStyle(FARBE.holz).fillRect(f.x, Y, f.b, 11).fillStyle(FARBE.holzHell).fillRect(f.x, Y, f.b, 1);
    rahmen.fillStyle(FARBE.holzDunkel).fillRect(f.x, Y + 11, f.b, 1);
    new Pixeltext(this, 0, Y + 1, t(f.text), FARBE.schrift).zentriere(f.x + f.b / 2).setDepth(3);
  }

  /** Eine Kachel als eigene kleine Textur, damit sie sich sauber wiederholen lässt. */
  private einzelkachel(kacheln: string): string {
    const name = `${kacheln}-boden`;
    if (!this.textures.exists(name)) {
      const flaeche = this.textures.createCanvas(name, 16, 16)!;
      flaeche.context.drawImage(this.textures.get(kacheln).getSourceImage() as CanvasImageSource, 0, 0, 16, 16, 0, 0, 16, 16);
      flaeche.refresh();
    }
    return name;
  }

  /** Lose Halme von Station zu Station. Was noch nicht frei ist, liegt nur dünn da. */
  private maleSpur(): void {
    const g = this.add.graphics().setDepth(4);
    const zufall = new Phaser.Math.RandomDataGenerator(['heuspur']);
    for (let i = 1; i < this.stationen.length; i++) {
      const [a, b] = [this.stationen[i - 1], this.stationen[i]];
      const weite = Math.hypot(b.x - a.x, b.y - a.y);
      for (let d = 6; d < weite - 6; d += b.frei ? 1.1 : 5) {
        const x = Math.round(a.x + ((b.x - a.x) * d) / weite) + zufall.between(-3, 3);
        const y = Math.round(a.y + ((b.y - a.y) * d) / weite) + 2 + zufall.between(-2, 2);
        g.fillStyle(FARBE.heu[zufall.between(0, 4)]).fillRect(x, y, zufall.between(2, 5), 1);
      }
    }
  }

  private maleStation(s: Station, i: number): void {
    const g = this.add.graphics().setDepth(6);
    g.fillStyle(FARBE.dunkel, 0.35).fillRect(s.x - 10, s.y + 4, 20, 3);
    g.fillStyle(FARBE.holzDunkel).fillRect(s.x - 9, s.y - 3, 18, 8).fillRect(s.x - 10, s.y - 2, 20, 6);
    const farbe = !s.frei ? FARBE.gesperrt : stand.geschafft.includes(s.id) ? FARBE.salatHell : FARBE.auswahl;
    g.fillStyle(farbe).fillRect(s.x - 8, s.y - 2, 16, 5);
    if (!s.frei) {
      g.fillStyle(FARBE.schrift).fillRect(s.x - 2, s.y - 1, 5, 3).fillRect(s.x - 1, s.y - 3, 1, 2).fillRect(s.x + 1, s.y - 3, 1, 2).fillRect(s.x - 1, s.y - 3, 3, 1);
    }
    if (s.tor) this.maleTuerl(g, s);
    else if (!istGarten(s.id)) this.beschrifte(g, s);
    else if (!this.gartenansicht) neuesBild(this, s.x, s.y + 13, 'gaensebluemchen').setDepth(7).setAlpha(s.frei ? 1 : 0.45);
    const flaeche = this.add.zone(s.x, s.y + 1, 28, 30).setInteractive({ cursor: 'pointer' });
    flaeche.on('pointerup', () => (i === this.auswahl ? this.los() : this.waehle(i)));
  }

  private beschrifte(g: Phaser.GameObjects.Graphics, s: Station): void {
    g.fillStyle(FARBE.dunkel, 0.85).fillRect(s.x - 8, s.y + 7, 16, 14);
    new Pixeltext(this, 0, s.y + 7, platzVon(s.id), s.frei ? FARBE.hell : FARBE.gesperrt).zentriere(s.x + 0.5).setDepth(7);
    const hat = stand.auszeichnungen[s.id] ?? KEINE;
    [hat.leckerli, hat.teller, hat.unerwischt].forEach((da, n) => {
      g.fillStyle(da ? FARBE.gold : FARBE.gesperrt, da ? 1 : 0.6).fillRect(s.x - 6 + n * 5, s.y + 16, 3, 3);
    });
  }

  private maleTuerl(g: Phaser.GameObjects.Graphics, s: Station): void {
    g.fillStyle(FARBE.holzHell);
    for (let x = -7; x <= 5; x += 4) g.fillRect(s.x + x, s.y + 6, 3, 12).fillRect(s.x + x + 1, s.y + 5, 1, 1);
    g.fillStyle(FARBE.holzDunkel).fillRect(s.x - 8, s.y + 9, 17, 1).fillRect(s.x - 8, s.y + 14, 17, 1);
  }
}
