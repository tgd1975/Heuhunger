import * as Phaser from 'phaser';
import { posenbild, type Pose } from '../../../gemeinsam/figuren/posen';
import type { Wer } from '../../../gemeinsam/figuren/wer';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { schreibeGross } from '../../../gemeinsam/oberflaeche/grossschrift';
import { imSpiel } from '../../../gemeinsam/rahmen/imSpiel';
import { geraeusch, starteMusik } from '../../../gemeinsam/ton';
import daten from '../../daten/abspann.json';
import moebel from '../../daten/moebel.json';
import { ANSICHT, EBENE } from '../ansicht';
import { Tuerlicht } from '../darstellung/Tuerlicht';
import { augenblick, naechsterHalt, SCHLUSS, type Augenblick, type Stimmung } from '../drehbuch';
import { beruehrung, steuerung } from '../eingabe';
import { omabild } from '../grafik';
import { wochensumme } from '../spielstand';
import { mit, texte } from '../texte';
import { blendeEin, zuDenTagen, type Runde } from './wege';

const T = texte.abspann;
const { boden, kram: [kramX, kramY] } = daten.bild;
/** So schaut es unterm Bett aus, solange niemand hineinschaut. */
const FINSTER = 0x62566e;

/** Nach dem Sonntagmittag: Die Oma kommt, schaut sich um und als Einzige unters Bett. */
export class Abspann extends Phaser.Scene {
  private runde: Runde = 'muffin';
  private uhr = 0;
  /** Millisekunden, in denen noch kein Druck zählt */
  private sperre = 0;
  private geht = false;
  private tuer!: Tuerlicht;
  private oma!: Phaser.GameObjects.Sprite;
  private papier!: Phaser.GameObjects.Image;
  private kram!: Phaser.GameObjects.Image;
  private schein!: Phaser.GameObjects.Graphics;
  private figuren: [Wer, Phaser.GameObjects.Sprite][] = [];
  private worte: Phaser.GameObjects.Container[] = [];
  /** Was zuletzt zu sehen war, damit Ton und Text nur beim Wechsel kommen */
  private vorher?: Augenblick;

  constructor() {
    super('abspann');
  }

  create({ runde }: { runde: Runde }): void {
    this.runde = runde;
    this.uhr = 0;
    this.sperre = ANSICHT.siegertafelSperreMs;
    this.geht = false;
    this.vorher = undefined;
    this.worte = [];
    imSpiel(false);
    beruehrung.zeigeFuer(0);
    starteMusik('abspann');
    blendeEin(this);
    this.add.image(0, 0, 'saustall-zimmer-abspann').setOrigin(0);
    for (const art of ['kasten', 'kuebel', 'kiste', 'laden'] as const) {
      this.add.sprite(moebel.allein[art].x, ANSICHT.moebelBoden, `saustall-${art}-allein`, 0).setOrigin(0, 1).setDepth(EBENE.moebel);
    }
    this.schein = this.add.graphics().setDepth(EBENE.moebel);
    this.kram = this.add.image(kramX, kramY, 'saustall-kram').setOrigin(0, 1).setDepth(EBENE.liegend);
    this.oma = this.add.sprite(0, boden, 'saustall-oma').setOrigin(0.5, 1).setDepth(EBENE.figuren).setVisible(false);
    this.papier = this.add.image(0, 0, 'saustall-papier').setDepth(EBENE.figuren + 1).setVisible(false);
    const wer: Wer[] = runde === 'miteinander' || runde === 'duell' ? ['muffin', 'brownie'] : [runde];
    const plaetze = wer.length > 1 ? daten.bild.figuren.zwei : daten.bild.figuren.eine;
    this.figuren = wer.map((w, i) => [w, this.add.sprite(plaetze[i], boden, w).setOrigin(0.5, 1).setDepth(EBENE.figuren)]);
    // Das Licht fällt nur auf Wand und Boden, sonst verblasst die Oma darin.
    this.tuer = new Tuerlicht(this, false, (EBENE.kulisse + EBENE.moebel) / 2);
    this.input.on('pointerup', () => this.weiter());
    steuerung.leere();
  }

  update(_zeit: number, ms: number): void {
    const schritte = Math.min(4, ms / 16.667);
    this.uhr += schritte;
    this.zeichne(schritte);
    steuerung.lies();
    const ganz = steuerung.nimm('pause');
    const gedrueckt = steuerung.nimmIrgendeine() || ganz;
    if (this.sperre > 0) this.sperre -= ms;
    else if (gedrueckt) this.weiter(ganz);
  }

  private zeichne(schritte: number): void {
    const jetzt = augenblick(this.uhr);
    const { vorher } = this;
    if (jetzt.tuer) this.tuer.oeffne(schritte);
    if (jetzt.tuer && !vorher?.tuer) geraeusch('tuer');
    this.oma.setVisible(!!jetzt.oma);
    if (jetzt.oma) this.oma.setX(jetzt.oma.x).setFrame(omabild(jetzt.oma.bild));
    this.papier.setVisible(!!jetzt.papier);
    if (jetzt.papier) {
      if (vorher?.papier && vorher.papier.x === daten.papier.hand[0] && jetzt.papier.x !== vorher.papier.x) geraeusch('plumps');
      this.papier.setPosition(jetzt.papier.x, jetzt.papier.y);
    }
    this.kram.setTint(jetzt.licht ? 0xffffff : FINSTER);
    this.schein.clear();
    if (jetzt.licht) this.schein.fillStyle(0xffe9a8, 0.28).fillRect(kramX - 1, kramY - 16, 84, 16);
    for (const [wer, bild] of this.figuren) this.zeichneFigur(wer, bild, jetzt.stimmung);
    if (!vorher || jetzt.zeile !== vorher.zeile || jetzt.schluss !== vorher.schluss) this.schreibe(jetzt);
    // Auch wenn er von selbst kommt: Wer gerade drückt, soll den Schluss noch sehen.
    if (jetzt.schluss && !vorher?.schluss) this.sperre = ANSICHT.siegertafelSperreMs;
    this.vorher = jetzt;
  }

  private zeichneFigur(wer: Wer, bild: Phaser.GameObjects.Sprite, stimmung: Stimmung): void {
    // Wie im Menü: Muffin schnuppert, Brownie macht Männchen.
    const ruhig: Pose = wer === 'muffin' ? (this.uhr % 200 < 70 ? 'schnuppern' : 'stehen') : this.uhr % 280 < 110 ? 'maennchen' : 'stehen';
    const pose: Record<Stimmung, Pose> = {
      ruhig,
      schreck: 'schreck',
      duckt: wer === 'muffin' ? 'kriechen' : 'schnuppern',
      freude: 'popcornen',
    };
    const huepf = stimmung === 'freude' ? Math.abs(Math.sin(this.uhr * 0.12 + (wer === 'muffin' ? 0 : 1.6))) * 8 : 0;
    bild.setFrame(posenbild(pose[stimmung])).setY(Math.round(boden - huepf));
  }

  private schreibe({ zeile, schluss }: Augenblick): void {
    this.worte.forEach((w) => w.destroy());
    this.worte = [];
    const setze = (y: number, text: string, farbe: number = FARBE.hell): void => void this.worte.push(schreibeGross(this, 160, y, text, 1, farbe).setDepth(EBENE.zahlen));
    if (schluss) {
      const zwei = this.runde === 'miteinander';
      setze(16, mit(zwei ? T.punkte_zwei : T.punkte, wochensumme(this.runde === 'duell' ? 'miteinander' : this.runde)), FARBE.auswahl);
      setze(32, T.schluss);
      setze(48, `▶ ${T.weiter}`);
      geraeusch('fertig');
    } else if (zeile !== undefined) setze(32, T.zeilen[zeile]);
  }

  /** Jeder Druck führt eine Zeile weiter, Esc gleich zum Schluss. Von dort geht es zu den Tagen. */
  private weiter(ganz = false): void {
    if (this.geht || this.sperre > 0) return;
    if (this.uhr < SCHLUSS) {
      this.uhr = ganz ? SCHLUSS : naechsterHalt(this.uhr);
      if (this.uhr >= SCHLUSS) this.sperre = ANSICHT.siegertafelSperreMs;
      return;
    }
    this.geht = true;
    zuDenTagen(this, this.runde);
  }
}
