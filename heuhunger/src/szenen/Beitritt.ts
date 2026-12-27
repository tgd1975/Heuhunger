import * as Phaser from 'phaser';
import { beitrittRuheMs } from '../../daten/zuzweit.json';
import texte from '../../daten/texte/zuzweit.json';
import { BREITE, stelleAnsichtEin } from '../anzeige';
import { hintergrundtextur, ladeGrundbilder, ladeWelt, richteBilderEin } from '../../../gemeinsam/grafik/bilder';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { maleHolz } from '../../../gemeinsam/oberflaeche/Holztafel';
import { Pixeltext } from '../../../gemeinsam/schrift/Pixeltext';
import { umbrich } from '../../../gemeinsam/schrift/schrift';
import { klick } from '../../../gemeinsam/ton';
import { beruehrung, steuerung } from '../eingabe';
import { istTabletGross, tabletplatz, tastenplaetze, type Platz } from '../eingabe/plaetze';
import { KARTE, Platzkarte } from '../oberflaeche/Platzkarte';
import { beginneRunde } from '../runde';
import type { Wer } from '../welt/typen';
import { zumStart, zurKarte } from './wege';

const BEIDE: Wer[] = ['muffin', 'brownie'];
const OBEN = 17;
const UNTEN = OBEN + KARTE.h + 2;
/** Rechts unten bleibt Platz für den Lautsprecher. */
const KNOPF = { b: 88, h: 15, y: 162, abstand: 102 };

/** Vor dem Spiel zu zweit: Wer an seinem Platz etwas drückt, ist dabei. Danach lassen sich die Rollen tauschen. */
export class Beitritt extends Phaser.Scene {
  private plaetze: Record<Wer, Platz | undefined> = { muffin: undefined, brownie: undefined };
  private tablet!: Record<'links' | 'rechts', Platz>;
  private karten: Platzkarte[] = [];
  private fuss: Phaser.GameObjects.GameObject[] = [];
  /** Kurz nach einem Beitritt zählt derselbe Druck nicht auch noch als Befehl. */
  private ruheBis = 0;
  private hinweis = '';

  constructor() {
    super('beitritt');
  }

  init(): void {
    this.plaetze = { muffin: undefined, brownie: undefined };
    this.fuss = [];
    this.ruheBis = 0;
    this.hinweis = '';
  }

  preload(): void {
    ladeGrundbilder(this);
    ladeWelt(this, 'auslauf');
  }

  create(): void {
    stelleAnsichtEin('menue');
    richteBilderEin(this);
    this.add.image(0, this.scale.height, hintergrundtextur(this, 'auslauf')).setOrigin(0, 1);
    const kopf = this.add.graphics();
    maleHolz(kopf, 60, 1, BREITE - 120, 14);
    new Pixeltext(this, 0, 4, texte.titel, FARBE.schrift).zentriere(BREITE / 2);
    this.karten = BEIDE.map((wer, i) => new Platzkarte(this, wer, i ? BREITE - KARTE.b - 8 : 8, OBEN));
    this.tablet = { links: tabletplatz('links', beruehrung.haelften), rechts: tabletplatz('rechts', beruehrung.haelften) };
    this.input.on('pointerdown', (z: Phaser.Input.Pointer, ueber: unknown[]) => z.wasTouch && ueber.length === 0 && this.tippe(z.x));
    // Was vom Menü noch gedrückt ist, soll niemanden anmelden.
    for (const { quelle } of tastenplaetze) {
      quelle.aktualisiere();
      quelle.nimmFrische();
    }
    steuerung.leere();
    this.zeige();
  }

  update(zeit: number): void {
    for (const platz of tastenplaetze) {
      platz.quelle.aktualisiere();
      if (platz.quelle.nimmFrische().length && this.trittBei(platz)) this.ruheBis = zeit + beitrittRuheMs;
    }
    if (zeit >= this.ruheBis) {
      if (steuerung.nimm('zurueck')) return this.zurueck();
      if (steuerung.nimm('links') || steuerung.nimm('rechts')) this.tausche();
      if (steuerung.nimm('ok')) return this.los();
    }
    steuerung.nimmIrgendeine();
  }

  private get voll(): boolean {
    return this.plaetze.muffin !== undefined && this.plaetze.brownie !== undefined;
  }

  private tippe(x: number): void {
    if (this.voll) return;
    this.hinweis = istTabletGross() ? '' : texte.handy;
    if (this.hinweis) return this.zeige();
    if (this.trittBei(x < BREITE / 2 ? this.tablet.links : this.tablet.rechts)) this.ruheBis = this.time.now + beitrittRuheMs;
  }

  private trittBei(platz: Platz): boolean {
    if (this.voll || BEIDE.some((wer) => this.plaetze[wer] === platz)) return false;
    this.plaetze[this.plaetze.muffin ? 'brownie' : 'muffin'] = platz;
    this.hinweis = '';
    this.zeige();
    return true;
  }

  private tausche(): void {
    if (!this.voll) return;
    this.plaetze = { muffin: this.plaetze.brownie, brownie: this.plaetze.muffin };
    klick();
    this.zeige();
  }

  private los(): void {
    const { muffin, brownie } = this.plaetze;
    if (!muffin || !brownie) return;
    klick();
    beginneRunde({ muffin, brownie });
    zurKarte(this);
  }

  /** Erst alle abmelden, dann zurück zum Start. */
  private zurueck(): void {
    klick();
    if (!BEIDE.some((wer) => this.plaetze[wer])) return zumStart(this);
    this.plaetze = { muffin: undefined, brownie: undefined };
    this.zeige();
  }

  // --- Bild ------------------------------------------------------------------------

  private zeige(): void {
    this.karten.forEach((k) => k.zeige(this.plaetze[k.wer]));
    this.fuss.forEach((o) => o.destroy());
    const g = this.add.graphics();
    this.fuss = [g];
    maleHolz(g, 8, UNTEN, BREITE - 16, KNOPF.y - UNTEN - 2);
    if (this.hinweis) this.zeilen(umbrich(this.hinweis, BREITE - 40));
    else if (this.voll) this.zeilen([texte.bereit]);
    else this.angebot();
    this.knopf(g, 8, texte.zurueck, () => this.zurueck());
    if (!this.voll) return;
    this.knopf(g, 8 + KNOPF.abstand, texte.tauschen, () => this.tausche());
    this.knopf(g, 8 + 2 * KNOPF.abstand, texte.los, () => this.los(), true);
  }

  private zeilen(zeilen: string[]): void {
    const text = new Pixeltext(this, 0, UNTEN + 16 - zeilen.length * 5, ' ', FARBE.schrift).setze(zeilen, FARBE.schrift, true);
    this.fuss.push(text.zentriere(BREITE / 2));
  }

  /** Welche Plätze es gibt und womit man sich dort meldet. */
  private angebot(): void {
    this.fuss.push(new Pixeltext(this, 0, UNTEN + 3, texte.beitreten, FARBE.schrift).zentriere(BREITE / 2));
    const { angebot } = texte;
    const sichtbar = istTabletGross() ? angebot : angebot.slice(0, -1);
    const zeilen = [sichtbar.slice(0, 2), sichtbar.slice(2)].map((z) => z.map(([wo, was]) => `${wo}: ${was}`).join('   '));
    zeilen.forEach((z, i) => this.fuss.push(new Pixeltext(this, 0, UNTEN + 12 + i * 8, z, FARBE.tafel).zentriere(BREITE / 2)));
  }

  private knopf(g: Phaser.GameObjects.Graphics, x: number, text: string, tue: () => void, wichtig = false): void {
    maleHolz(g, x, KNOPF.y, KNOPF.b, KNOPF.h);
    if (wichtig) g.fillStyle(FARBE.auswahl).fillRect(x + 2, KNOPF.y + 2, KNOPF.b - 4, KNOPF.h - 5);
    const flaeche = this.add.zone(x, KNOPF.y - 2, KNOPF.b, KNOPF.h + 4).setOrigin(0).setInteractive({ cursor: 'pointer' });
    // Erst nach dem Klick, denn `tue` baut die Knöpfe neu auf.
    flaeche.on('pointerup', () => this.time.delayedCall(0, tue));
    this.fuss.push(flaeche, new Pixeltext(this, 0, KNOPF.y + 3, text, FARBE.schrift).zentriere(x + KNOPF.b / 2));
  }
}
