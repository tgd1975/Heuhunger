import type { Pose } from '../../gemeinsam/figuren/posen';
import daten from '../besuch.json';

/** Wo die Füße sind und wie die Figur dasteht. Winkel in Grad, im Uhrzeigersinn. */
export interface Lage {
  x: number;
  y: number;
  winkel: number;
  blick: 1 | -1;
  pose: Pose;
}

interface Schritt {
  dauer: number;
  /** Lage bei q von 0 bis 1. */
  bei(q: number): Lage;
}

const GANG: Record<'laufen' | 'kriechen', Pose[]> = {
  laufen: ['laufen', 'laufen2'],
  kriechen: ['kriechen', 'kriechen2'],
};

/** Eine Folge von Bewegungen, jede fängt dort an, wo die vorige aufhört. */
export class Ablauf {
  private readonly schritte: Schritt[] = [];
  private zeit = 0;

  constructor(private ende: Lage) {}

  /** Gerade zu einem Punkt, am Boden oder an der Wand. */
  gehe(x: number, y: number, tempo: number, gang: 'laufen' | 'kriechen' = 'laufen'): this {
    const von = this.ende;
    const strecke = Math.hypot(x - von.x, y - von.y);
    const blick = von.winkel || x === von.x ? von.blick : x < von.x ? -1 : 1;
    return this.dazu((strecke / tempo) * 1000, (q) => ({
      x: von.x + (x - von.x) * q,
      y: von.y + (y - von.y) * q,
      winkel: von.winkel,
      blick,
      pose: q === 1 ? 'stehen' : GANG[gang][Math.floor((strecke * q) / daten.schrittlaenge) % 2],
    }));
  }

  /** Im Bogen zu einem Punkt, dabei dreht sich die Figur in den neuen Winkel. */
  springe(x: number, y: number, bogen: number, dauer: number, dreh: Partial<Pick<Lage, 'winkel' | 'blick'>> = {}): this {
    const von = this.ende;
    const winkel = dreh.winkel ?? 0;
    const blick = dreh.blick ?? (x === von.x ? von.blick : x < von.x ? -1 : 1);
    return this.dazu(dauer, (q) => ({
      x: von.x + (x - von.x) * q,
      y: von.y + (y - von.y) * q - Math.sin(q * Math.PI) * bogen,
      winkel: von.winkel + (winkel - von.winkel) * q,
      blick,
      pose: q === 1 ? 'stehen' : 'springen',
    }));
  }

  schau(blick: 1 | -1): this {
    this.ende = { ...this.ende, blick };
    return this;
  }

  bleib(pose: Pose, dauer: number): this {
    const da = { ...this.ende, pose };
    return this.dazu(dauer, () => da);
  }

  /** Lage nach weiteren `ms`, oder nichts mehr, wenn alles getan ist. */
  weiter(ms: number): Lage | undefined {
    this.zeit += ms;
    while (this.schritte.length && this.zeit >= this.schritte[0].dauer) this.zeit -= this.schritte.shift()!.dauer;
    return this.schritte[0]?.bei(this.zeit / this.schritte[0].dauer);
  }

  get schluss(): Lage {
    return this.ende;
  }

  private dazu(dauer: number, bei: (q: number) => Lage): this {
    if (dauer > 0) this.schritte.push({ dauer, bei });
    this.ende = { ...bei(1), pose: 'stehen' };
    return this;
  }
}
