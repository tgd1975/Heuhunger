import * as Phaser from 'phaser';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { BREITE } from '../../../gemeinsam/rahmen/spiel';
import { Holztafel } from '../../../gemeinsam/oberflaeche/Holztafel';
import type { Pixeltext } from '../../../gemeinsam/schrift/Pixeltext';
import { geraeusch, klick, starteMusik } from '../../../gemeinsam/ton';
import buehne from '../../daten/buehne.json';
import { speichere, stand } from '../ablage';
import { Haende } from '../darstellung/Haende';
import { Schriftbild } from '../darstellung/Schriftbild';
import { faerbe } from '../darstellung/tippfarben';
import { umbruch } from '../darstellung/tippschrift';
import { hoere } from '../eingabe/ohr';
import { Kopfzeile } from '../oberflaeche/Kopfzeile';
import { t } from '../oberflaeche/texte';
import { brieftext } from '../uebung/brief';
import { Tippzeile } from '../uebung/Tippzeile';
import { hinweisZuFehler } from './hinweise';
import { zumMenue } from './wege';

const P = buehne.tippbrief;
const MASS = 2;
const PLATZ = (304 - 2 * P.rand) / MASS;
const zeilen = umbruch(brieftext, PLATZ);

/** Der ganze Brief in großer Schrift. Die Stelle bleibt gespeichert, Pause ist jederzeit möglich. */
export class Brieftippen extends Phaser.Scene {
  private zeile!: Tippzeile;
  private bilder: Schriftbild[] = [];
  private haende?: Haende;
  private kopf!: Kopfzeile;
  private unten!: Pixeltext;
  private blatt!: Phaser.GameObjects.Image;

  constructor() {
    super('brieftippen');
  }

  create(): void {
    starteMusik('kinderzimmer');
    this.add.image(0, 0, 'pfoten-tisch').setOrigin(0);
    this.blatt = this.add.image(buehne.papier.x, buehne.papier.y, 'pfoten-papier').setOrigin(0);
    this.bilder = [...Array(stand.finger ? P.mitHaenden : P.zeilen).keys()].map((i) => new Schriftbild(this, buehne.papier.x + P.rand, P.y + i * P.zeile, PLATZ + 4).setScale(MASS));
    this.haende = stand.finger ? new Haende(this, P.haende) : undefined;
    const zurueck = (): void => {
      speichere();
      zumMenue(this);
    };
    this.kopf = new Kopfzeile(this, zurueck, t('teil_brief'));
    this.unten = new Holztafel(this, 230, 14).setPosition(8, 164).schreibe(3, ' ', FARBE.schrift);
    const stelle = stand.briefstelle < brieftext.length ? stand.briefstelle : 0;
    this.zeile = new Tippzeile(brieftext, true, stand.tasten, performance.now(), stelle);
    hoere(this, { zeichen: (z, fest) => this.tippe(z, fest), steuer: (s) => s === 'zurueck' && zurueck() });
    this.zeige();
  }

  private tippe(z: string, feststell: boolean): void {
    const { soll } = this.zeile;
    const antwort = this.zeile.tippe(z, performance.now());
    if (antwort === 'egal') return;
    if (antwort === 'falsch') {
      geraeusch('mutlos');
      this.unten.setze(hinweisZuFehler(soll, z, feststell) ?? this.rest()).zentriere(115);
      const x = buehne.papier.x + P.rand;
      this.tweens.add({ targets: this.bilder, x: { from: x + 2, to: x }, duration: 120 });
      return;
    }
    klick();
    stand.briefstelle = this.zeile.stelle;
    if (soll === ' ') speichere();
    this.zeige();
    if (antwort === 'fertig') this.fertig();
  }

  private rest(): string {
    return t('brief_tippen', { rest: brieftext.length - this.zeile.stelle });
  }

  private zeige(): void {
    const { stelle } = this.zeile;
    const jetzt = Math.max(0, zeilen.findIndex((z) => stelle < z.bis));
    // Die aktuelle Zeile steht an zweiter Stelle, damit man vorauslesen kann.
    const erste = Math.min(Math.max(0, jetzt - 1), Math.max(0, zeilen.length - this.bilder.length));
    this.bilder.forEach((bild, i) => {
      const z = zeilen[erste + i];
      if (z) bild.zeile(faerbe(this.zeile, undefined, z.von, z.bis));
      else bild.male(() => {});
    });
    this.haende?.zeige(this.zeile.soll, true);
    this.kopf.zeigeFortschritt(stelle / brieftext.length);
    this.unten.setze(this.rest()).zentriere(115);
  }

  /** Der Brief faltet sich zusammen und fliegt davon. */
  private fertig(): void {
    stand.briefstelle = 0;
    stand.geliefert = true;
    speichere();
    geraeusch('fertig');
    this.haende?.verschwinde();
    this.unten.setze(' ');
    this.tweens.add({ targets: this.bilder, alpha: 0, duration: 500 });
    this.tweens.add({
      targets: this.blatt, delay: 400, duration: 900, scale: 0.1, x: BREITE + 10, y: 0, angle: 40, ease: 'Quad.easeIn',
      onComplete: () => this.scene.start('finale'),
    });
  }
}
