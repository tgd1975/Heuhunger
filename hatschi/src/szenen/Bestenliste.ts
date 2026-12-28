import * as Phaser from 'phaser';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { Holztafel } from '../../../gemeinsam/oberflaeche/Holztafel';
import { Pixeltext } from '../../../gemeinsam/schrift/Pixeltext';
import { klick } from '../../../gemeinsam/ton';
import { steuerung } from '../eingabe';
import { LEVEL } from '../leveldaten';
import { schreibeListe } from '../../../gemeinsam/oberflaeche/listenspalte';
import { gesamt, liste, PLAETZE, type Durchgang } from '../spielstand';
import { mit, texte } from '../texte';

const T = texte.listen;
const HEFTE: Durchgang[] = ['muffin', 'brownie', 'zuzweit'];
const B = 300;
const H = 118;
const JE_SEITE = 3;
const SPALTE = 98;
/** Zuerst alles zusammen, dann Level für Level */
const SEITEN = Math.ceil((LEVEL.length + 1) / JE_SEITE);

/** Bestenlisten zum Blättern: links und rechts durch die Level, hinauf und hinunter durch die drei Hefte. */
export class Bestenliste extends Phaser.Scene {
  private heft = 0;
  private seite = 0;
  private tafel?: Holztafel;

  constructor() {
    super('bestenliste');
  }

  create(daten: { durchgang?: Durchgang }): void {
    this.heft = Math.max(0, HEFTE.indexOf(daten.durchgang ?? 'muffin'));
    this.seite = 0;
    this.tafel = undefined;
    this.add.image(0, 0, 'hatschi-menue').setOrigin(0);
    this.add.image(160, 0, 'hatschi-titel').setOrigin(0.5, 0);
    steuerung.leere();
    this.zeichne();
  }

  update(): void {
    steuerung.lies();
    if (steuerung.nimm('links')) this.blaettere(-1);
    if (steuerung.nimm('rechts')) this.blaettere(1);
    if (steuerung.nimm('hoch')) this.wechsle(-1);
    if (steuerung.nimm('runter')) this.wechsle(1);
    const raus = steuerung.nimm('ok') || steuerung.nimm('zurueck');
    steuerung.nimmIrgendeine();
    if (raus) this.zurueck();
  }

  private zurueck(): void {
    klick();
    this.scene.start('menue', { durchgang: HEFTE[this.heft] });
  }

  private blaettere(weite: number): void {
    this.seite = (this.seite + weite + SEITEN) % SEITEN;
    klick();
    this.zeichne();
  }

  private wechsle(weite: number): void {
    this.heft = (this.heft + weite + HEFTE.length) % HEFTE.length;
    klick();
    this.zeichne();
  }

  private zeichne(): void {
    this.tafel?.destroy();
    const tafel = new Holztafel(this, B, H).setY(52) as Holztafel;
    this.tafel = tafel;
    const d = HEFTE[this.heft];
    this.taste(tafel, 60, 0, B - 120, 16, () => this.wechsle(1));
    tafel.schreibe(5, `▲ ${T[d]} ▼`);
    tafel.schreibe(17, `${this.seite + 1}/${SEITEN}`, FARBE.tafel);
    for (let i = 0; i < JE_SEITE; i++) {
      const nr = this.seite * JE_SEITE + i - 1;
      const level = LEVEL[nr];
      if (nr >= 0 && !level) continue;
      const x = 9 + i * SPALTE;
      const mitte = x + (SPALTE - 12) / 2;
      tafel.add(new Pixeltext(this, 0, 29, nr < 0 ? T.gesamt : mit(T.level, nr + 1), FARBE.schrift).zentriere(mitte));
      tafel.add(this.add.graphics().fillStyle(FARBE.holzDunkel).fillRect(x, 40, SPALTE - 12, 1));
      schreibeListe(tafel, x, 44, SPALTE - 12, nr < 0 ? gesamt(d) : liste(d, level.id), { plaetze: PLAETZE, leer: T.leer });
    }
    for (const [zeichen, x, weite] of [['◀', 10, -1], ['▶', B - 18, 1]] as const) {
      tafel.add(new Pixeltext(this, x, 9, zeichen, FARBE.warnung).setScale(2));
      this.taste(tafel, x < 50 ? 0 : B - 46, 0, 46, 28, () => this.blaettere(weite));
    }
    tafel.schreibe(H - 13, T.zurueck);
    this.taste(tafel, B / 2 - 40, H - 18, 80, 18, () => this.zurueck());
  }

  private taste(tafel: Holztafel, x: number, y: number, b: number, h: number, tue: () => void): void {
    const zone = this.add.zone(x, y, b, h).setOrigin(0).setInteractive({ cursor: 'pointer' });
    // Erst nach dem Klick umbauen, der Knopf verschwindet dabei nämlich.
    zone.on('pointerup', () => this.time.delayedCall(0, tue));
    tafel.add(zone);
  }
}
