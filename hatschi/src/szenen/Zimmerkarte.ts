import * as Phaser from 'phaser';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { Pixeltext } from '../../../gemeinsam/schrift/Pixeltext';
import { geraeusch, klick, starteMusik } from '../../../gemeinsam/ton';
import { beruehrung, steuerung } from '../eingabe';
import { figurbild, tuerbild } from '../grafik';
import { LEVEL } from '../leveldaten';
import { schreibeGross } from '../../../gemeinsam/oberflaeche/grossschrift';
import { geschafftBis, liste, offenBis, punkteBisher, sitzordnung, weiterBei, type Durchgang } from '../spielstand';
import { mit, texte } from '../texte';
import { TUEREN, ZIMMER, type Tuerort } from '../zimmer';
import { imSpiel } from './rahmen';
import { starteSpiel, summeVon } from './wege';

const T = texte.karte;
const JE_ZIMMER = 5;
const LEISTE_Y = 168;

/** Das Haus mit vier Zimmern und je fünf Türen. Offen ist, was der Reihe nach schon dran war. */
export class Zimmerkarte extends Phaser.Scene {
  private durchgang: Durchgang = 'muffin';
  private wahl = 0;
  private figuren: Phaser.GameObjects.Sprite[] = [];
  private leiste!: Pixeltext;
  private rechts!: Pixeltext;
  private geht = false;

  constructor() {
    super('zimmerkarte');
  }

  create(daten: { durchgang: Durchgang; level?: number }): void {
    this.durchgang = daten.durchgang;
    this.geht = false;
    imSpiel(false);
    beruehrung.zeige([]);
    const offen = offenBis(this.durchgang);
    this.wahl = Math.min(offen, daten.level ?? (weiterBei(this.durchgang) || offen));
    starteMusik(ZIMMER[Math.floor(this.wahl / JE_ZIMMER)].musik);
    this.add.image(0, 0, 'hatschi-karte').setOrigin(0);
    const titel = this.durchgang === 'zuzweit' ? T.zuzweit : mit(T.titel, texte.figuren[this.durchgang]);
    schreibeGross(this, 160, 4, titel, 1);
    for (const z of ZIMMER) new Pixeltext(this, z.x + 5, z.y + 4, z.name, 0x4a3a44);
    for (const t of TUEREN) this.baueTuer(t, offen);
    const wer = this.durchgang === 'zuzweit' ? sitzordnung() : [this.durchgang];
    this.figuren = wer.map((w) => this.add.sprite(0, 0, `hatschi-${w}`).setOrigin(0.5, 1).setDepth(10));
    this.add.graphics().fillStyle(0x2e2832).fillRect(0, LEISTE_Y, 320, 12).setDepth(5);
    this.leiste = new Pixeltext(this, 6, LEISTE_Y + 1, ' ', FARBE.hell).setDepth(6);
    this.rechts = new Pixeltext(this, 0, LEISTE_Y + 1, ' ', FARBE.gold).setDepth(6);
    // Am Computer liegen rechts unten Knöpfe über dem Bild, also endet die Zeile davor.
    this.taste(0, LEISTE_Y - 3, 250, 15, () => this.los());
    const raus = new Pixeltext(this, 6, 5, `◀ ${T.zurueck}`, 0xc8c4dc);
    this.taste(0, 0, raus.breite + 14, 17, () => this.zurueck());
    steuerung.leere();
    this.zeige();
  }

  update(zeit: number): void {
    steuerung.lies();
    const huepf = Math.abs(Math.sin(zeit / 170)) * 3;
    const t = TUEREN[this.wahl];
    this.figuren.forEach((f, i) => f.setPosition(t.x + (this.figuren.length > 1 ? (i ? 9 : -9) : 0), Math.round(t.y + 7 - huepf)).setFrame(figurbild(huepf > 1.4 ? 'springen' : 'haube')).setFlipX(i > 0));
    if (this.geht) return;
    if (steuerung.nimm('links')) this.gehe(-1);
    if (steuerung.nimm('rechts')) this.gehe(1);
    if (steuerung.nimm('hoch')) this.gehe(-2 * JE_ZIMMER);
    if (steuerung.nimm('runter')) this.gehe(2 * JE_ZIMMER);
    const [ok, weg] = [steuerung.nimm('ok'), steuerung.nimm('zurueck')];
    steuerung.nimmIrgendeine();
    if (ok) this.los();
    else if (weg) this.zurueck();
  }

  private gehe(weite: number): void {
    this.waehle(this.wahl + weite);
  }

  private waehle(nr: number): void {
    if (nr === this.wahl || nr < 0 || nr > offenBis(this.durchgang)) return;
    this.wahl = nr;
    klick();
    this.zeige();
  }

  private los(): void {
    if (this.geht) return;
    this.geht = true;
    geraeusch('gatter');
    starteSpiel(this, this.durchgang, this.wahl);
  }

  private zurueck(): void {
    if (this.geht) return;
    klick();
    this.scene.start('menue', { durchgang: this.durchgang });
  }

  private zeige(): void {
    const level = LEVEL[this.wahl];
    this.leiste.setze(`${this.wahl + 1}  ${level.name}`);
    const weiter = this.wahl > 0 && this.wahl === weiterBei(this.durchgang);
    const best = liste(this.durchgang, level.id)[0];
    const text = weiter ? mit(T.weiter, summeVon(punkteBisher(this.durchgang))) : best ? `${best.name} ${best.punkte}` : '';
    this.rechts.setze(text || ' ').setX(240 - this.rechts.breite);
    starteMusik(ZIMMER[Math.floor(this.wahl / JE_ZIMMER)].musik);
  }

  private baueTuer({ nr, schild, x, y }: Tuerort, offen: number): void {
    const geht = nr >= 0 && nr <= offen;
    const zustand = nr < 0 ? 'dunkel' : !geht ? 'zu' : nr < geschafftBis(this.durchgang) ? 'geschafft' : 'offen';
    this.add.sprite(x, y, 'hatschi-tueren', tuerbild(zustand)).setOrigin(0.5, 1);
    new Pixeltext(this, 0, y - 36, String(schild), nr < 0 ? 0x7c7690 : FARBE.schrift).zentriere(x);
    // Ein Salatblatt an der Klinke: hier war schon alles sauber.
    if (zustand === 'geschafft') this.add.image(x, y - 14, 'dinge', 'salat');
    if (!geht) return;
    this.taste(x - 12, y - 38, 24, 46, () => (this.wahl === nr ? this.los() : this.waehle(nr)));
  }

  private taste(x: number, y: number, b: number, h: number, tue: () => void): void {
    this.add.zone(x, y, b, h).setOrigin(0).setInteractive({ cursor: 'pointer' }).on('pointerup', tue);
  }
}
