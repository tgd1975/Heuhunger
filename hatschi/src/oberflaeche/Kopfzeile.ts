import type * as Phaser from 'phaser';
import { neuesBild } from '../../../gemeinsam/grafik/bilder';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { Pixeltext } from '../../../gemeinsam/schrift/Pixeltext';
import { BREITE } from '../../../gemeinsam/rahmen/spiel';
import { ANSICHT, EBENE } from '../ansicht';
import { mit, texte } from '../texte';
import type { Spielfigur } from '../welt/Spielfigur';
import type { Welt } from '../welt/Welt';
import { WERTE } from '../welt/werte';

const Y = 3;
const HERZ = 9;

/** Eine Person in der Kopfzeile: Herzen, Name, Punkte. Rechts sitzt sie gespiegelt. */
class Platz {
  private readonly herzen: Phaser.GameObjects.Image[];
  private readonly punkte: Pixeltext;
  /** Läuft den echten Punkten nach */
  private gezeigt: number;

  constructor(
    szene: Phaser.Scene,
    private readonly figur: Spielfigur,
    private readonly rechts: boolean,
    punkte: number,
  ) {
    const x = (weg: number): number => (rechts ? BREITE - 8 - weg : 8 + weg);
    this.herzen = Array.from({ length: WERTE.herzen.jeLevel }, (_, i) => neuesBild(szene, x(i * HERZ + 4), Y + 4, 'herz').setDepth(EBENE.kopf));
    const name = new Pixeltext(szene, 0, Y - 1, texte.figuren[figur.wer], figur.wer === 'muffin' ? 0xf0a070 : 0xf2d09e).setDepth(EBENE.kopf);
    const ab = WERTE.herzen.jeLevel * HERZ + 4;
    name.setX(rechts ? x(ab) - name.breite : x(ab));
    this.rand = ab + name.breite + 7;
    this.gezeigt = punkte;
    this.punkte = new Pixeltext(szene, 0, Y - 1, String(punkte), FARBE.hell).setDepth(EBENE.kopf);
    this.zeichne(punkte, 0);
  }

  private readonly rand: number;

  zeichne(punkte: number, zeit: number): void {
    this.gezeigt += Math.ceil((punkte - this.gezeigt) / 6);
    this.punkte.setze(String(this.gezeigt));
    this.punkte.setX(this.rechts ? BREITE - 8 - this.rand - this.punkte.breite : 8 + this.rand);
    // Das letzte Herz pocht.
    const letztes = this.figur.herzen === 1 && zeit % 40 < 8;
    this.herzen.forEach((h, i) => h.setAlpha(i < this.figur.herzen ? 1 : 0.22).setY(Y + 4 - (letztes && !i ? 1 : 0)));
  }
}

/** Oben liegt die Anzeige über der Deckenreihe. */
export class Kopfzeile {
  private readonly plaetze: { wer: Spielfigur['wer']; platz: Platz }[];
  private readonly mitte: Pixeltext;
  private zeit = 0;

  constructor(
    szene: Phaser.Scene,
    private readonly welt: Welt,
    private readonly level: number,
    pausiere: () => void,
  ) {
    const g = szene.add.graphics().setDepth(EBENE.kopf);
    g.fillStyle(0x1e465c).fillRect(0, 0, BREITE, ANSICHT.kopfHoehe);
    g.fillStyle(0x5eaabc).fillRect(0, ANSICHT.kopfHoehe - 1, BREITE, 1);
    this.plaetze = welt.figuren.map((f, i) => ({ wer: f.wer, platz: new Platz(szene, f, i === 1, welt.punkte[f.wer]) }));
    this.mitte = new Pixeltext(szene, 0, Y - 1, ' ', 0xaad8e4).setDepth(EBENE.kopf);
    szene.add.zone(110, 0, 100, ANSICHT.kopfHoehe + 4).setOrigin(0).setInteractive({ cursor: 'pointer' }).on('pointerup', pausiere);
    this.zeichne();
  }

  zeichne(): void {
    this.zeit++;
    for (const { wer, platz } of this.plaetze) platz.zeichne(this.welt.punkte[wer], this.zeit);
    const text = this.plaetze.length > 1 ? mit(texte.spiel.summe, this.welt.summe) : mit(texte.spiel.level, this.level + 1);
    this.mitte.setze(text).zentriere(BREITE / 2);
  }
}
