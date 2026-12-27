import belegung from '../../daten/belegung.json';
import type { Quelle, Taste } from './Quelle';

const { schwelleX, schwelleY } = belegung.gamepad;

export interface Padbelegung {
  tasten: Record<string, string[]>;
  /** Richtungen `x-`, `x+`, `y-`, `y+`. */
  stick: Record<string, string[]>;
}

/** Gamepad mit Standardbelegung. Ohne feste Nummer zählt jedes angesteckte. */
export class Spielpad implements Quelle {
  readonly geraet = 'gamepad';
  readonly gehalten = new Set<Taste>();
  /** Gedrückte Knöpfe und Stickrichtungen im letzten Bild, mit dem, was sie bewirken. */
  private unten = new Map<string, Taste[]>();
  private frisch: Taste[] = [];

  constructor(
    private readonly nummer?: number,
    private readonly belegt: Padbelegung = belegung.gamepad,
  ) {}

  aktualisiere(): void {
    const jetzt = new Map<string, Taste[]>();
    const { tasten, stick } = this.belegt;
    for (const pad of navigator.getGamepads?.() ?? []) {
      if (!pad?.connected || (this.nummer !== undefined && pad.index !== this.nummer)) continue;
      for (const [nr, was] of Object.entries(tasten)) if (pad.buttons[Number(nr)]?.pressed) jetzt.set(`${pad.index}/${nr}`, was as Taste[]);
      const [x = 0, y = 0] = pad.axes;
      const lage = { 'x-': x < -schwelleX, 'x+': x > schwelleX, 'y-': y < -schwelleY, 'y+': y > schwelleY };
      for (const [seite, an] of Object.entries(lage)) if (an) jetzt.set(`${pad.index}/${seite}`, (stick[seite] ?? []) as Taste[]);
    }
    this.gehalten.clear();
    for (const [knopf, was] of jetzt) {
      if (!this.unten.has(knopf)) this.frisch.push(...was);
      was.forEach((t) => this.gehalten.add(t));
    }
    this.unten = jetzt;
  }

  nimmFrische(): Taste[] {
    const liste = this.frisch;
    this.frisch = [];
    return liste;
  }
}
