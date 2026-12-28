import type { Kette } from '../blasen/Kette';
import type { Gegner } from '../gegner/Gegner';
import type { Ort } from '../Karte';
import type { Welt } from '../Welt';

/** Wasser oder Wind: zieht eine Zeit lang durchs Bild, trägt Gegner mit und lässt sie am Ende fliegen. */
export abstract class Wirkung {
  abstract readonly durch: 'wasser' | 'wind';
  /** Wer gerade mitgetragen wird, und wo */
  readonly beute: { g: Gegner; ort: Ort }[] = [];
  vorbei = false;
  alter = 0;

  constructor(
    protected readonly welt: Welt,
    readonly kette: Kette,
    public x: number,
    public y: number,
  ) {}

  abstract schritt(): void;

  protected trageMit(g: Gegner): void {
    g.gefangen = true;
    this.beute.push({ g, ort: { x: g.x, y: g.y } });
    this.welt.melde({ art: 'faengt', x: g.x, y: g.y - 6, anzahl: this.beute.length });
  }

  /** Alles Mitgetragene fliegt davon und zählt zur Kette. */
  protected beende(): void {
    if (this.vorbei) return;
    this.vorbei = true;
    if (!this.beute.length) return;
    const { welt, kette, x, y } = this;
    let punkte = 0;
    for (const { g, ort } of this.beute) punkte += welt.beute.schleudere(g, { x: ort.x, y: ort.y - 6 }, kette);
    welt.zuZweit.pruefeDoppelplatzer(kette);
    welt.melde({ art: 'weggetragen', durch: this.durch, wer: kette.wer, x, y, anzahl: this.beute.length, punkte });
    if (kette.gegner > 1) welt.melde({ art: 'kette', wer: kette.wer, x, y, gegner: kette.gegner });
  }
}
