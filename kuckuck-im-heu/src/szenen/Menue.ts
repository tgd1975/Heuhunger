import * as Phaser from 'phaser';
import stufen from '../../daten/stufen.json';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { Holztafel, maleHolz } from '../../../gemeinsam/oberflaeche/Holztafel';
import { Pixeltext } from '../../../gemeinsam/schrift/Pixeltext';
import { zurAuswahl } from '../../../gemeinsam/rahmen/wege';
import { klick, starteMusik } from '../../../gemeinsam/ton';
import { stelleHaufenAuf, stelleKulisseAuf } from '../darstellung/Kulisse';
import { Zaungaeste } from '../darstellung/Zaungaeste';
import { ladeBilder } from '../grafik';
import { Auswahl, type Punkt } from '../oberflaeche/Auswahl';
import { Satz } from '../regeln/Satz';
import { bestleistung, blaettereSatz, gewaehlterSatz, schalteLeertaste, willLeertaste } from '../spielstand';
import { TOUCH } from '../tasten';
import { mit, texte } from '../texte';

const B = 244;
const TAFEL_Y = 52;
const STUFEN_Y = 29;
const ZEILE = 22;
const SCHALTER_Y = STUFEN_Y + 3 * ZEILE + 2;
const SCHALTER_H = 13;
const H = SCHALTER_Y + SCHALTER_H + 4;
const { KeyCodes } = Phaser.Input.Keyboard;
/** Damit scrollt der Browser oder öffnet seine Schnellsuche. Beides soll er bleiben lassen. */
const ABFANGEN = [KeyCodes.SPACE, KeyCodes.UP, KeyCodes.DOWN, KeyCodes.LEFT, KeyCodes.RIGHT, KeyCodes.PERIOD, KeyCodes.FORWARD_SLASH, KeyCodes.MINUS];

/** Titel, Tastensatz zum Blättern, die drei Stufen und der Schalter für die Leertaste. */
export class Menue extends Phaser.Scene {
  private gaeste!: Zaungaeste;
  private tafel?: Holztafel;
  private auswahl?: Auswahl;
  private heu: Phaser.GameObjects.Image[] = [];

  constructor() {
    super('menue');
  }

  preload(): void {
    ladeBilder(this);
  }

  create(daten: { stufe?: string }): void {
    starteMusik('gehege');
    this.input.keyboard?.addCapture(ABFANGEN);
    this.heu = stelleKulisseAuf(this, this.satz());
    this.add.image(160, 3, 'kuckuck-titel').setOrigin(0.5, 0).setDepth(50);
    this.gaeste = new Zaungaeste(this, TAFEL_Y + 1, { muffin: 86, brownie: 234 }, { hoch: 23 });
    this.schreibeHinweis(TOUCH ? texte.hinweis_touch : texte.hinweis_tastatur);
    this.auswahl = this.tafel = undefined;
    this.baueTafel(Math.max(0, stufen.findIndex((s) => s.id === daten.stufe)));
  }

  update(_zeit: number, ms: number): void {
    this.gaeste.aktualisiere(ms);
  }

  private satz(): Satz {
    return new Satz(gewaehlterSatz(), willLeertaste());
  }

  /** Nach jedem Umschalten neu, mit dem Zeiger an derselben Stelle. */
  private baueTafel(start: number): void {
    const satz = this.satz();
    this.tafel?.destroy();
    const tafel = new Holztafel(this, B, H);
    tafel.setY(TAFEL_Y);
    this.tafel = tafel;
    const punkte: Punkt[] = stufen.map((s, i) => ({ x: 5, y: STUFEN_Y + i * ZEILE, b: B - 10, h: ZEILE - 1, tue: () => void this.scene.start('runde', { stufe: s.id }) }));
    if (Satz.kannLeertaste(satz.id)) punkte.push({ x: 5, y: SCHALTER_Y, b: B - 10, h: SCHALTER_H, tue: () => this.stelleUm(schalteLeertaste) });
    const blaettere = (schritt: 1 | -1): void => this.stelleUm(() => blaettereSatz(schritt));
    this.auswahl = new Auswahl(tafel, punkte, { start, blaettere, raus: zurAuswahl });
    this.schreibeSatz(tafel, satz, blaettere);
    stufen.forEach((s, i) => this.schreibeStufe(tafel, satz, s.id, punkte[i].y));
    this.schreibeSchalter(tafel, satz);
  }

  private stelleUm(was: () => void): void {
    was();
    this.heu.forEach((bild) => bild.destroy());
    this.heu = stelleHaufenAuf(this, this.satz());
    this.baueTafel(this.auswahl?.gewaehlt ?? 0);
  }

  private schreibeSatz(tafel: Holztafel, satz: Satz, blaettere: (schritt: 1 | -1) => void): void {
    const { name, zweck } = texte.saetze[satz.id as keyof typeof texte.saetze];
    tafel.schreibe(4, name);
    tafel.schreibe(14, zweck, FARBE.tafel);
    const strich = this.add.graphics().fillStyle(FARBE.holzDunkel).fillRect(8, STUFEN_Y - 3, B - 16, 1);
    tafel.add(strich);
    for (const [zeichen, x, schritt] of [['◀', 10, -1], ['▶', B - 18, 1]] as const) {
      const flaeche = this.add.zone(x - 8, 0, 26, STUFEN_Y - 4).setOrigin(0).setInteractive({ cursor: 'pointer' });
      flaeche.on('pointerup', () => {
        klick();
        blaettere(schritt);
      });
      tafel.add([new Pixeltext(this, x, 4, zeichen, FARBE.warnung).setScale(2), flaeche]);
    }
  }

  private schreibeStufe(tafel: Holztafel, satz: Satz, stufe: string, y: number): void {
    const { name, text } = texte.stufen[stufe as keyof typeof texte.stufen];
    const best = bestleistung(satz.kennung(stufe));
    const rechts = new Pixeltext(this, 0, y + 2, best ? mit(texte.best, best) : texte.noch_nichts, best ? FARBE.schrift : FARBE.gesperrt);
    tafel.add([new Pixeltext(this, 13, y + 2, name, FARBE.schrift), new Pixeltext(this, 13, y + 11, text, FARBE.tafel), rechts.setX(B - 13 - rechts.breite)]);
  }

  private schreibeSchalter(tafel: Holztafel, satz: Satz): void {
    if (!Satz.kannLeertaste(satz.id)) {
      tafel.schreibe(SCHALTER_Y + 3, texte.ohne_leertaste, FARBE.gesperrt);
      return;
    }
    const an = satz.mitLeertaste;
    const kasten = this.add.graphics();
    kasten.fillStyle(FARBE.schrift).fillRect(13, SCHALTER_Y + 2, 9, 9);
    kasten.fillStyle(an ? FARBE.salatHell : FARBE.hell).fillRect(14, SCHALTER_Y + 3, 7, 7);
    if (an) kasten.fillStyle(FARBE.schrift).fillRect(16, SCHALTER_Y + 5, 3, 3);
    const rechts = new Pixeltext(this, 0, SCHALTER_Y + 3, an ? texte.an : texte.aus_schalter, FARBE.schrift);
    tafel.add([kasten, new Pixeltext(this, 28, SCHALTER_Y + 3, texte.mit_leertaste, FARBE.schrift), rechts.setX(B - 13 - rechts.breite)]);
  }

  private schreibeHinweis(text: string): void {
    const zeile = new Pixeltext(this, 0, 168, text, FARBE.schrift).zentriere(134).setDepth(51);
    maleHolz(this.add.graphics().setDepth(50), zeile.x - 6, 165, zeile.breite + 12, 14);
  }
}
