import type * as Phaser from 'phaser';
import { Pixeltext } from '../schrift/Pixeltext';
import { klick } from '../ton';
import { FARBE } from './farben';
import type { Holztafel } from './Holztafel';

const LAENGE = 8;
const RAD = ' ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÜ0123456789-.!';
const PLATZ = 22;

/** Was die Eingabe von der Steuerung des Spiels braucht */
export interface Tasten {
  /** Das zuletzt benutzte Gerät */
  letztes: string;
  nimm(taste: 'links' | 'rechts' | 'hoch' | 'runter' | 'ok'): boolean;
  nimmIrgendeine(): boolean;
}

export interface Eingabeart {
  /** Aufschrift des Knopfs unter den Rädern */
  fertig: string;
  /** Oberkante dieses Knopfs, ab Oberkante der Räder gemessen */
  knopf: number;
  /** Solange getippt wird, dürfen Zeichentasten nichts steuern. */
  tippen(an: boolean): void;
}

/** Acht Buchstabenräder wie am Spielautomaten. Mit Tastatur tippt man einfach. */
export class Namenseingabe {
  private readonly zeichen: string[];
  private stelle = 0;
  private readonly stift: Phaser.GameObjects.Graphics;
  private readonly buchstaben: Pixeltext[] = [];
  private readonly links: number;
  private readonly tippe = (e: KeyboardEvent): void => this.beiTaste(e);

  constructor(
    private readonly tafel: Holztafel,
    private readonly y: number,
    vorschlag: string,
    private readonly art: Eingabeart,
    private readonly beiFertig: (name: string) => void,
  ) {
    this.zeichen = [...vorschlag.padEnd(LAENGE)].slice(0, LAENGE);
    this.links = Math.round((tafel.b - LAENGE * PLATZ) / 2);
    this.stift = tafel.scene.add.graphics().setScrollFactor(0);
    tafel.add(this.stift);
    for (let i = 0; i < LAENGE; i++) this.baueRad(i);
    this.flaeche(tafel.b / 2 - 30, y + art.knopf, 60, 14, () => this.fertig());
    tafel.schreibe(y + art.knopf + 2, art.fertig);
    art.tippen(true);
    window.addEventListener('keydown', this.tippe);
    this.zeichne();
  }

  lies(s: Tasten): void {
    if (s.nimm('links')) this.gehe(-1);
    if (s.nimm('rechts')) this.gehe(1);
    if (s.nimm('hoch')) this.drehe(1);
    if (s.nimm('runter')) this.drehe(-1);
    if (s.nimm('ok')) {
      // Enter schließt ab, am Gamepad rückt A Buchstabe für Buchstabe weiter.
      if (s.letztes === 'tastatur' || this.stelle === LAENGE) return this.fertig();
      this.gehe(this.zeichen[this.stelle] === ' ' ? LAENGE - this.stelle : 1);
    }
    s.nimmIrgendeine();
  }

  /** Muss auch beim Verlassen der Szene laufen, sonst bliebe die Tastatur im Tippmodus. */
  schliesse(): void {
    this.art.tippen(false);
    window.removeEventListener('keydown', this.tippe);
  }

  private fertig(): void {
    this.schliesse();
    this.beiFertig(this.zeichen.join('').trim());
  }

  private beiTaste(e: KeyboardEvent): void {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Backspace') {
      e.preventDefault();
      if (this.stelle === LAENGE || this.zeichen[this.stelle] === ' ') this.stelle = Math.max(0, this.stelle - 1);
      this.zeichen[this.stelle] = ' ';
      return this.zeichne();
    }
    const z = e.key.toUpperCase();
    if (z.length !== 1 || !RAD.includes(z) || this.stelle >= LAENGE) return;
    e.preventDefault();
    // Die Leertaste, mit der man eben hierhergekommen ist, soll nicht gleich den Namen löschen. Vorn steht ohnehin nie eine Lücke.
    if (e.repeat || (z === ' ' && this.stelle === 0)) return;
    this.zeichen[this.stelle] = z;
    this.gehe(1);
  }

  private gehe(weite: number): void {
    this.stelle = Math.max(0, Math.min(LAENGE, this.stelle + weite));
    klick();
    this.zeichne();
  }

  private drehe(richtung: number): void {
    if (this.stelle >= LAENGE) return;
    const nr = RAD.indexOf(this.zeichen[this.stelle]);
    this.zeichen[this.stelle] = RAD[(nr + richtung + RAD.length) % RAD.length];
    klick();
    this.zeichne();
  }

  private baueRad(i: number): void {
    const x = this.links + i * PLATZ;
    const zeichen = new Pixeltext(this.tafel.scene, 0, this.y + 16, ' ', FARBE.schrift).setScale(2).fest();
    this.tafel.add(zeichen);
    this.buchstaben.push(zeichen);
    this.flaeche(x, this.y - 4, PLATZ, 18, () => this.tippeRad(i, 1));
    this.flaeche(x, this.y + 14, PLATZ, 20, () => this.tippeRad(i, 0));
    // Der untere Pfeil reicht bis knapp an den Knopf.
    this.flaeche(x, this.y + 34, PLATZ, this.art.knopf - 35, () => this.tippeRad(i, -1));
  }

  private tippeRad(i: number, richtung: number): void {
    this.stelle = i;
    if (richtung) this.drehe(richtung);
    else this.zeichne();
  }

  private flaeche(x: number, y: number, b: number, h: number, tue: () => void): void {
    const zone = this.tafel.scene.add.zone(x, y, b, h).setOrigin(0).setScrollFactor(0).setInteractive({ cursor: 'pointer' });
    zone.on('pointerup', tue);
    this.tafel.add(zone);
  }

  private zeichne(): void {
    const g = this.stift.clear();
    for (let i = 0; i < LAENGE; i++) {
      const x = this.links + i * PLATZ;
      const an = i === this.stelle;
      g.fillStyle(FARBE.holzDunkel).fillRect(x + 1, this.y + 14, PLATZ - 2, 20);
      g.fillStyle(an ? FARBE.auswahl : FARBE.holzHell).fillRect(x + 2, this.y + 15, PLATZ - 4, 18);
      g.fillStyle(an ? FARBE.schrift : FARBE.gesperrt);
      for (let n = 0; n < 4; n++) {
        g.fillRect(x + PLATZ / 2 - 1 - n, this.y + 6 + n, 2 + n * 2, 1);
        g.fillRect(x + PLATZ / 2 - 1 - n, this.y + 41 - n, 2 + n * 2, 1);
      }
      const zeichen = this.buchstaben[i].setze(this.zeichen[i]);
      zeichen.setX(Math.round(x + PLATZ / 2 - zeichen.breite));
    }
    if (this.stelle === LAENGE) g.fillStyle(FARBE.auswahl).fillRect(this.tafel.b / 2 - 28, this.y + this.art.knopf, 56, 13);
  }
}
