import type * as Phaser from 'phaser';
import type { Figurkoerper } from '../welt/Figurkoerper';
import { mitteX, unten } from '../welt/geometrie';
import { KACHEL } from '../welt/geometrie';
import type { Welt } from '../welt/Welt';
import type { Ausschnitt, Blickfeld } from './Blickfeld';

const VORAUS = 26;
const AUSBLICK_TEMPO = 110;
const AUSBLICK_WEIT = 26 * KACHEL;
/** So weit unten im Bild stehen die Füße. */
export const HOEHE_IM_BILD = 0.62;

/** So viel höher als das Bild darf ein Level sein und trotzdem still stehen: Oben fehlt dann nur leere Luft. */
const UEBERSTAND = KACHEL;

/** Niedrige Level sitzen am unteren Bildrand auf. */
export function grenzen(szene: Phaser.Scene, welt: Welt): { rechts: number; oben: number; unten: number } {
  const { width, height } = szene.scale;
  const { breite, hoehe } = welt.karte;
  const u = hoehe * KACHEL - height;
  return { rechts: Math.max(0, breite * KACHEL - width), oben: u <= UEBERSTAND ? u : 0, unten: u };
}

/** Wie weit Muffins Blick beim Schauen aus der Deckung vorausgewandert ist. */
export class Ausblick {
  weite = 0;

  get ruht(): boolean {
    return Math.abs(this.weite) < 2;
  }

  /** `ort`: Linker Bildrand ohne Ausblick, `rechts`: der letzte mögliche. */
  schaue(dt: number, f: Figurkoerper | undefined, ort: number, rechts: number): void {
    const spaeht = f !== undefined && f.wer === 'muffin' && f.deckung && f.sinnZeit > 0.45;
    if (spaeht) this.weite += f.blick * AUSBLICK_TEMPO * dt;
    else this.weite -= this.weite * Math.min(1, dt * 5);
    this.weite = Math.max(-AUSBLICK_WEIT, -ort, Math.min(AUSBLICK_WEIT, rechts - ort, this.weite));
  }
}

/** Weiche Kamera auf der gespielten Figur. Beim Sondieren aus der Deckung fährt sie voraus. */
export class Blickfang implements Blickfeld {
  private x = 0;
  private y = 0;
  private voraus = 0;
  private readonly ausblick = new Ausblick();

  /** `von`: Hier beginnt die Fahrt, sonst gleich bei der Figur. */
  constructor(
    private readonly szene: Phaser.Scene,
    private readonly welt: Welt,
    von?: { x: number; y: number },
  ) {
    this.voraus = welt.figur.blick * VORAUS;
    ({ x: this.x, y: this.y } = von ?? this.ziel());
  }

  get ausschnitte(): Ausschnitt[] {
    const { main } = this.szene.cameras;
    const { unten: u, oben } = grenzen(this.szene, this.welt);
    return [{ x: main.scrollX, y: main.scrollY, breite: this.szene.scale.width, bildX: 0, senkrecht: u <= oben ? 1 : (this.y - oben) / (u - oben) }];
  }

  fuer(): Ausschnitt {
    return this.ausschnitte[0];
  }

  zeichne(dt: number, beben: { x: number; y: number }): void {
    const f = this.welt.figur;
    this.voraus += (f.blick * VORAUS - this.voraus) * Math.min(1, dt * 1.8);
    this.ausblick.schaue(dt, f, this.basis(), grenzen(this.szene, this.welt).rechts);
    const ziel = this.ziel();
    this.x += (ziel.x - this.x) * Math.min(1, dt * 7);
    this.y += (ziel.y - this.y) * Math.min(1, dt * 5);
    const { rechts, unten: u, oben } = grenzen(this.szene, this.welt);
    this.x = Math.max(0, Math.min(rechts, this.x));
    this.y = Math.max(oben, Math.min(u, this.y));
    this.szene.cameras.main.setScroll(Math.round(this.x) + beben.x, Math.round(this.y) + beben.y);
  }

  loese(): void {
    // Die Hauptkamera bleibt, wie sie ist.
  }

  private basis(): number {
    const { rechts } = grenzen(this.szene, this.welt);
    return Math.max(0, Math.min(rechts, mitteX(this.welt.figur) + this.voraus - this.szene.scale.width / 2));
  }

  private ziel(): { x: number; y: number } {
    const { unten: u, oben } = grenzen(this.szene, this.welt);
    const y = unten(this.welt.figur) - this.szene.scale.height * HOEHE_IM_BILD;
    return { x: this.basis() + this.ausblick.weite, y: Math.max(oben, Math.min(u, y)) };
  }
}
