import type * as Phaser from 'phaser';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { BREITE } from '../../../gemeinsam/rahmen/spiel';
import { Pixeltext } from '../../../gemeinsam/schrift/Pixeltext';
import { ANSICHT, EBENE } from '../ansicht';
import { texte } from '../texte';
import type { Seite } from '../welt/Seite';
import type { Welt } from '../welt/Welt';
import { WERTE } from '../welt/werte';

const Y = 2;

const NAMENSFARBE = { muffin: 0xf0a070, brownie: 0xf2d09e, beide: 0xffd860 };

/** Name und Punkte: eine Person, miteinander beide. Rechts gespiegelt. */
class Platz {
  private readonly name: Pixeltext;
  private readonly punkte: Pixeltext;
  /** Läuft den echten Punkten nach */
  private gezeigt = 0;

  constructor(
    szene: Phaser.Scene,
    private readonly seite: Seite,
  ) {
    const { figuren, rechts } = seite;
    const [name, farbe] = figuren.length > 1 ? [texte.kopf.beide, NAMENSFARBE.beide] : [texte.figuren[figuren[0].wer], NAMENSFARBE[figuren[0].wer]];
    this.name = new Pixeltext(szene, 0, Y, name, farbe).setDepth(EBENE.kopf);
    this.name.setX(rechts ? BREITE - 8 - this.name.breite : 8);
    this.punkte = new Pixeltext(szene, 0, Y, '0', FARBE.hell).setDepth(EBENE.kopf);
  }

  zeichne(): void {
    const weg = this.seite.punkte - this.gezeigt;
    this.gezeigt += Math.sign(weg) * Math.ceil(Math.abs(weg) / 6);
    this.punkte.setze(String(this.gezeigt));
    const ab = this.name.breite + 7;
    this.punkte.setX(this.seite.rechts ? BREITE - 8 - ab - this.punkte.breite : 8 + ab);
  }
}

/** Oben liegt die Anzeige über der Bettdecke: Punkte, Tag und Zeit. */
export class Kopfzeile {
  private readonly plaetze: Platz[];
  private readonly zeit: Pixeltext;
  private readonly zuZweit: boolean;

  constructor(
    szene: Phaser.Scene,
    private readonly welt: Welt,
    pausiere: () => void,
  ) {
    this.zuZweit = welt.seiten.length > 1;
    const g = szene.add.graphics().setDepth(EBENE.kopf);
    g.fillStyle(FARBE.dunkel).fillRect(0, 0, BREITE, ANSICHT.kopfHoehe);
    g.fillStyle(FARBE.holzDunkel).fillRect(0, ANSICHT.kopfHoehe - 1, BREITE, 1);
    this.plaetze = welt.seiten.map((s) => new Platz(szene, s));
    this.zeit = new Pixeltext(szene, 0, Y, ' ', FARBE.hell).setDepth(EBENE.kopf);
    if (!this.zuZweit) new Pixeltext(szene, 0, Y, welt.level.tag, FARBE.holzHell).setDepth(EBENE.kopf).zentriere(BREITE / 2);
    szene.add.zone(110, 0, 100, ANSICHT.kopfHoehe + 4).setOrigin(0).setInteractive({ cursor: 'pointer' }).on('pointerup', pausiere);
    this.zeichne();
  }

  zeichne(): void {
    this.plaetze.forEach((p) => p.zeichne());
    const s = Math.max(0, Math.ceil(this.welt.restzeit / 60));
    const knapp = this.welt.restzeit <= WERTE.ablauf.rest && this.welt.zeit % 30 < 15;
    this.zeit.setze(`${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, knapp ? 0xff8870 : FARBE.hell);
    if (this.zuZweit) this.zeit.zentriere(BREITE / 2);
    else this.zeit.setX(BREITE - 8 - this.zeit.breite);
  }
}
