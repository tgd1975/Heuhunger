import type * as Phaser from 'phaser';
import ansicht from '../../daten/ansicht.json';
import kurbeln from '../../daten/arten/kurbeln.json';
import bilder from '../../daten/bilder.json';
import { Figur } from '../../../gemeinsam/figuren/Figur';
import type { Pose } from '../../../gemeinsam/figuren/posen';
import { neuesBild } from '../../../gemeinsam/grafik/bilder';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { geraeusch } from '../../../gemeinsam/ton';
import { type Brett, glasOben, type Kurbeln } from '../regeln/Kurbeln';
import type { Ereignis } from '../regeln/typen';
import type { Griffbild } from './Griffbild';

const A = ansicht.kurbeln;
const K = kurbeln;
const KORB = bilder.korb;
/** So lange sieht man Brownie an, was gerade passiert ist */
const POSE_MS = 600;

/**
 * Das Küchenregal von der Seite: Brownie an der Kurbel, der Korb am Seil, rechts das Gemüse, links das Glas.
 * Alles liegt in einem Behälter über dem Tisch, so ist es mit einem Griff wieder weg.
 */
export class Kurbelbild implements Griffbild {
  private readonly ganz: Phaser.GameObjects.Container;
  private readonly hell: Phaser.GameObjects.Image;
  private readonly brownie: Figur;
  private readonly kurbel: Phaser.GameObjects.Graphics;
  private readonly seil: Phaser.GameObjects.Graphics;
  private readonly streifen: Phaser.GameObjects.Graphics;
  private readonly brett: Phaser.GameObjects.Image;
  private readonly glasbrett: Phaser.GameObjects.Image;
  private readonly glas: Phaser.GameObjects.Image;
  private readonly hinten: Phaser.GameObjects.Image;
  private readonly vorn: Phaser.GameObjects.Image;
  private readonly balken: Phaser.GameObjects.Graphics;
  private gemuese?: Phaser.GameObjects.Image;
  /** Das Ziel, das gerade dasteht. Bleibt stehen, während das Gemüse hineinrollt */
  private gezeigt?: Brett;
  /** Wo der Korb im Bild hängt. Er fährt den Regeln ganz knapp nach */
  private y: number;
  private stoss?: { von: number; ms: number };
  private rollt?: number;
  private raste: number;
  private poseMs = 0;
  private zeit = 0;

  constructor(
    private readonly szene: Phaser.Scene,
    private readonly griff: Kurbeln,
  ) {
    this.ganz = szene.add.container(0, 0).setDepth(ansicht.ebenen.geschirr);
    const lege = <T extends Phaser.GameObjects.GameObject>(ding: T): T => {
      this.ganz.add(ding);
      return ding;
    };
    const bild = (name: string): Phaser.GameObjects.Image => lege(szene.add.image(0, 0, `stibitzt-${name}`).setOrigin(0));
    bild('regal-nacht');
    this.hell = bild('regal-hell').setVisible(false);
    this.brownie = lege(new Figur(szene, 'brownie', A.brownie.x, A.brownie.y));
    this.brownie.pose('maennchen');
    this.kurbel = lege(szene.add.graphics());
    this.seil = lege(szene.add.graphics());
    this.streifen = lege(szene.add.graphics());
    this.brett = bild('brett').setPosition(A.brett.von, 0);
    this.glasbrett = bild('brett').setFlipX(true).setX(A.glasbrett.bis - bilder.brett.breite);
    this.glas = bild('glas').setX(K.glas.x - Math.floor(bilder.glas.breite / 2));
    const korb = (teil: number): Phaser.GameObjects.Image =>
      lege(szene.add.image(K.korb.x, 0, 'stibitzt-korb', teil).setOrigin(0.5, KORB.mitte / KORB.hoehe));
    this.hinten = korb(0);
    this.vorn = korb(1);
    this.balken = lege(szene.add.graphics());
    this.y = griff.korb;
    this.raste = Math.round(griff.korb / K.raste);
    this.aktualisiere(0);
  }

  aktualisiere(ms: number): void {
    this.zeit += ms;
    this.zeigeZiel();
    const schief = this.faehrt(ms);
    const korb = { x: K.korb.x + schief, y: Math.round(this.y) };
    this.hinten.setPosition(korb.x, korb.y);
    this.vorn.setPosition(korb.x, korb.y);
    this.zeigeStreifen();
    this.zeigeGemuese(ms, korb);
    this.zeigeSeil(korb);
    this.zeigeKurbel(ms);
  }

  reagiere(e: Ereignis): void {
    if (e.art === 'klirr' && this.gezeigt) {
      this.stoss = { von: this.gezeigt.anstoss, ms: 0 };
      this.posiere('schreck');
    }
    if (e.art === 'gelungen') {
      this.rollt = 0;
      this.posiere('popcornen');
      geraeusch('korb');
    }
    if (e.art === 'licht_an') this.hell.setVisible(true);
    // Endet die Runde bei Licht, kommt kein licht_aus mehr.
    if (e.art === 'licht_aus' || e.art === 'ende') this.hell.setVisible(false);
  }

  /** Alles wieder weg, der Tisch darunter kommt zum Vorschein. */
  raeume(): void {
    this.ganz.destroy();
  }

  private posiere(pose: Pose): void {
    this.brownie.pose(pose);
    this.poseMs = POSE_MS;
  }

  private zeigeZiel(): void {
    const { ziel } = this.griff;
    if (!ziel || ziel.nr === this.gezeigt?.nr) return;
    this.gezeigt = ziel;
    this.rollt = undefined;
    const oben = ziel.y + A.brett.unterStreifen;
    this.brett.setY(oben);
    this.glas.setY(glasOben(ziel));
    this.glasbrett.setY(glasOben(ziel) + K.glas.hoehe);
    this.gemuese?.destroy();
    this.gemuese = neuesBild(this.szene, A.brett.gemueseX, oben, ziel.bild).setOrigin(0.5, 1);
    this.ganz.addAt(this.gemuese, this.ganz.getIndex(this.vorn));
  }

  /** Fährt den Korb nach oder lässt ihn zurückschwingen. Liefert, wie weit er dabei zur Seite hängt. */
  private faehrt(ms: number): number {
    const soll = this.griff.korb;
    const raste = Math.round(soll / K.raste);
    if (raste !== this.raste && !this.stoss) geraeusch('ratsche');
    this.raste = raste;
    if (!this.stoss) {
      this.y += (soll - this.y) * (1 - Math.exp(-ms / A.nachfahrenMs));
      if (Math.abs(soll - this.y) < 0.5) this.y = soll;
      return 0;
    }
    this.stoss.ms += ms;
    const q = Math.min(1, this.stoss.ms / K.zurueckMs);
    this.y = this.stoss.von + (soll - this.stoss.von) * (1 - (1 - q) ** 2);
    const wackelt = this.stoss.ms < A.wackeltMs && Math.floor(this.stoss.ms / ansicht.wackeltMs) % 2 === 0;
    this.glas.setX(K.glas.x - Math.floor(bilder.glas.breite / 2) - (wackelt ? 1 : 0));
    if (q >= 1) this.stoss = undefined;
    return Math.round(Math.sin(q * Math.PI * 3) * A.schwung * (1 - q));
  }

  /** Band mit zwei hellen Kanten und Pfeilen auf die Mitte: auch ohne Farbe zu erkennen. */
  private zeigeStreifen(): void {
    const g = this.streifen.clear();
    const b = this.balken.clear();
    const { ziel } = this.griff;
    if (!ziel) return;
    const S = A.streifen;
    const [leise, stark] = S.deckt;
    const puls = (1 + Math.sin((this.zeit / S.pulsMs) * Math.PI * 2)) / 2;
    const oben = ziel.y - ziel.halb;
    const hoch = ziel.halb * 2 + 1;
    const breit = S.bis - S.von;
    g.fillStyle(Number(S.farbe), leise + (stark - leise) * puls).fillRect(S.von, oben, breit, hoch);
    g.fillStyle(Number(S.kante));
    for (const y of [oben, oben + hoch - 1]) g.fillRect(S.von, y, breit, 1);
    for (let i = 0; i < 5; i++) {
      g.fillRect(S.von - 6 + i, ziel.y - 4 + i, 1, 9 - i * 2);
      g.fillRect(S.bis + 5 - i, ziel.y - 4 + i, 1, 9 - i * 2);
    }
    if (!this.griff.haltMs) return;
    const { x, breite, hoehe } = A.balken;
    const y = ziel.y - 1;
    b.fillStyle(FARBE.dunkel).fillRect(x, y, breite, hoehe);
    b.fillStyle(FARBE.hell).fillRect(x + 1, y + 1, Math.round((breite - 2) * this.griff.fortschritt), hoehe - 2);
  }

  /** Liegt am Brett, zappelt beim Stillhalten und rollt am Ende in den Korb. */
  private zeigeGemuese(ms: number, korb: { x: number; y: number }): void {
    const { gezeigt, gemuese } = this;
    if (!gezeigt || !gemuese) return;
    const liegt = { x: A.brett.gemueseX, y: gezeigt.y + A.brett.unterStreifen };
    if (this.rollt === undefined) {
      const zappelt = this.griff.haltMs && Math.floor(this.zeit / ansicht.wackeltMs) % 2 === 0;
      gemuese.setPosition(liegt.x - (zappelt ? 1 : 0), liegt.y);
      return;
    }
    this.rollt += ms;
    const q = Math.min(1, this.rollt / A.rolltMs);
    const drin = { x: korb.x, y: korb.y - 3 };
    gemuese.setPosition(Math.round(liegt.x + (drin.x - liegt.x) * q), Math.round(liegt.y + (drin.y - liegt.y) * q - Math.sin(q * Math.PI) * 6));
  }

  /** Von der Trommel zur Rolle und hinunter zum Henkel. */
  private zeigeSeil(korb: { x: number; y: number }): void {
    const { kurbel, rolle } = A;
    const g = this.seil.clear().lineStyle(1, Number(A.seilfarbe));
    g.lineBetween(kurbel.x, kurbel.y - kurbel.trommel, rolle.x, rolle.y - rolle.r);
    g.lineBetween(rolle.x + rolle.r + 0.5, rolle.y, korb.x + 0.5, korb.y - KORB.mitte + 1);
  }

  /** Winde und Rolle drehen sich mit dem Seil, und Brownie geht dabei ein bisserl mit. */
  private zeigeKurbel(ms: number): void {
    const { rolle } = A;
    const { x, y, arm, trommel, jeRaste } = A.kurbel;
    const winkel = Math.PI + (this.y / K.raste) * jeRaste;
    const g = this.kurbel.clear();
    rad(g, rolle.x, rolle.y, rolle.r, winkel, FARBE.blase, FARBE.dunkel);
    rad(g, x, y, trommel, winkel, FARBE.holzHell, FARBE.schrift);
    const griff = { x: Math.round(x + Math.cos(winkel) * arm), y: Math.round(y + Math.sin(winkel) * arm) };
    g.lineStyle(2, FARBE.dunkel).lineBetween(x, y, griff.x, griff.y);
    g.fillStyle(FARBE.dunkel).fillRect(griff.x - 2, griff.y - 2, 4, 4);
    g.fillStyle(FARBE.gold).fillRect(griff.x - 1, griff.y - 1, 2, 2);
    this.brownie.setY(A.brownie.y - (Math.sin(winkel) < -0.5 ? 1 : 0));
    this.poseMs -= ms;
    if (this.poseMs <= 0) this.brownie.pose('maennchen');
  }
}

/** Eine Scheibe mit Speichenkreuz, damit man das Drehen sieht. */
function rad(g: Phaser.GameObjects.Graphics, x: number, y: number, r: number, winkel: number, farbe: number, rand: number): void {
  g.fillStyle(farbe).fillCircle(x, y, r);
  g.lineStyle(1, rand).strokeCircle(x, y, r);
  for (const dreh of [0, Math.PI / 2]) {
    const [dx, dy] = [Math.cos(winkel + dreh) * (r - 1), Math.sin(winkel + dreh) * (r - 1)];
    g.lineBetween(x - dx, y - dy, x + dx, y + dy);
  }
}
