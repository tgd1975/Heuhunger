import * as Phaser from 'phaser';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { Holztafel } from '../../../gemeinsam/oberflaeche/Holztafel';
import { schreibeListe } from '../../../gemeinsam/oberflaeche/listenspalte';
import { imSpiel } from '../../../gemeinsam/rahmen/imSpiel';
import { Pixeltext } from '../../../gemeinsam/schrift/Pixeltext';
import { klick, starteMusik } from '../../../gemeinsam/ton';
import { listenseiten } from '../ablauf';
import { ANSICHT } from '../ansicht';
import { beruehrung, steuerung } from '../eingabe';
import { LEVEL } from '../leveldaten';
import { heftname } from '../oberflaeche/Bestenplatz';
import { gesamt, liste, PLAETZE, type Wertung } from '../spielstand';
import { texte } from '../texte';
import { blendeEin, wechsle } from './wege';

const T = texte.listen;
const HEFTE: Wertung[] = ['muffin', 'brownie', 'miteinander'];
const SEITEN = listenseiten();

/** Bestenlisten zum Blättern: links und rechts durch die Tage, hinauf und hinunter durch die drei Hefte. */
export class Bestenliste extends Phaser.Scene {
  private heft = 0;
  private seite = 0;
  private tafel?: Holztafel;
  private geht = false;

  constructor() {
    super('bestenliste');
  }

  create(): void {
    this.heft = this.seite = 0;
    this.tafel = undefined;
    this.geht = false;
    imSpiel(false);
    beruehrung.zeigeFuer(0);
    starteMusik('kinderzimmer');
    blendeEin(this);
    this.add.image(0, 0, 'saustall-menue').setOrigin(0);
    this.add.image(160, 10, 'saustall-titel').setOrigin(0.5, 0);
    steuerung.leere();
    this.zeichne();
  }

  update(): void {
    steuerung.lies();
    if (this.geht) return;
    if (steuerung.nimm('links')) this.blaettere(-1);
    if (steuerung.nimm('rechts')) this.blaettere(1);
    if (steuerung.nimm('hoch')) this.wechsleHeft(-1);
    if (steuerung.nimm('runter')) this.wechsleHeft(1);
    const [ok, zurueck, pause] = [steuerung.nimm('ok'), steuerung.nimm('zurueck'), steuerung.nimm('pause')];
    steuerung.nimmIrgendeine();
    if (ok || zurueck || pause) this.zurueck();
  }

  private zurueck(): void {
    if (this.geht) return;
    this.geht = true;
    klick();
    wechsle(this, () => this.scene.start('menue', { listen: true }));
  }

  private blaettere(weite: number): void {
    this.seite = (this.seite + weite + SEITEN.length) % SEITEN.length;
    klick();
    this.zeichne();
  }

  private wechsleHeft(weite: number): void {
    this.heft = (this.heft + weite + HEFTE.length) % HEFTE.length;
    klick();
    this.zeichne();
  }

  private zeichne(): void {
    this.tafel?.destroy();
    const { breite, hoehe, oben, spalte, liste: listenbreite } = ANSICHT.bestenliste;
    const tafel = new Holztafel(this, breite, hoehe).setY(oben) as Holztafel;
    this.tafel = tafel;
    const wer = HEFTE[this.heft];
    this.taste(tafel, 60, 0, breite - 120, 16, () => this.wechsleHeft(1));
    tafel.schreibe(5, `▲ ${heftname(wer)} ▼`);
    tafel.schreibe(17, `${this.seite + 1}/${SEITEN.length}`, FARBE.tafel);
    const seite = SEITEN[this.seite];
    seite.forEach((id, i) => {
      const x = (breite - seite.length * spalte) / 2 + (spalte - listenbreite) / 2 + i * spalte;
      const mitte = x + listenbreite / 2;
      const titel = id ? LEVEL.find((l) => l.id === id)!.tag : T.alle;
      tafel.add(new Pixeltext(this, 0, 29, titel, FARBE.schrift).zentriere(mitte));
      tafel.add(this.add.graphics().fillStyle(FARBE.holzDunkel).fillRect(x, 40, listenbreite, 1));
      schreibeListe(tafel, x, 44, listenbreite, id ? liste(wer, id) : gesamt(wer), { plaetze: PLAETZE, leer: T.leer });
    });
    for (const [zeichen, x, weite] of [['◀', 10, -1], ['▶', breite - 18, 1]] as const) {
      tafel.add(new Pixeltext(this, x, 9, zeichen, FARBE.warnung).setScale(2));
      this.taste(tafel, x < 50 ? 0 : breite - 46, 0, 46, 28, () => this.blaettere(weite));
    }
    tafel.schreibe(hoehe - 13, T.zurueck);
    this.taste(tafel, breite / 2 - 40, hoehe - 18, 80, 18, () => this.zurueck());
  }

  private taste(tafel: Holztafel, x: number, y: number, b: number, h: number, tue: () => void): void {
    const zone = this.add.zone(x, y, b, h).setOrigin(0).setInteractive({ cursor: 'pointer' });
    // Erst nach dem Klick umbauen, der Knopf verschwindet dabei nämlich.
    zone.on('pointerup', () => this.time.delayedCall(0, tue));
    tafel.add(zone);
  }
}
