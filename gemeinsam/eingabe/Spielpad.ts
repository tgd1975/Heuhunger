import { Quelle, type Taste } from './Quelle';

/** Knöpfe nach ihrer Nummer, Richtungen des Sticks als x-, x+, y-, y+. */
export interface Padbelegung {
  tasten: Record<string, Taste[]>;
  stick: Record<string, Taste[]>;
  schwelleX: number;
  schwelleY: number;
}

/** Gamepad mit Standardbelegung. `platz` zählt die angesteckten durch, ohne ihn gilt jedes. */
export class Spielpad extends Quelle {
  /** Gedrückte Knöpfe und Stickrichtungen im letzten Bild */
  private unten = new Map<string, Taste[]>();

  constructor(
    private readonly belegt: Padbelegung,
    private readonly platz?: number,
  ) {
    super('gamepad');
  }

  override aktualisiere(): void {
    const { tasten, stick, schwelleX, schwelleY } = this.belegt;
    const jetzt = new Map<string, Taste[]>();
    const pads = [...(navigator.getGamepads?.() ?? [])].filter((p) => p?.connected);
    for (const [i, pad] of pads.entries()) {
      if (!pad || (this.platz !== undefined && i !== this.platz)) continue;
      for (const [nr, was] of Object.entries(tasten)) if (pad.buttons[Number(nr)]?.pressed) jetzt.set(`${i}/${nr}`, was);
      const [x = 0, y = 0] = pad.axes;
      const lage = { 'x-': x < -schwelleX, 'x+': x > schwelleX, 'y-': y < -schwelleY, 'y+': y > schwelleY };
      for (const [seite, an] of Object.entries(lage)) if (an) jetzt.set(`${i}/${seite}`, stick[seite]);
    }
    this.gehalten.clear();
    for (const [knopf, was] of jetzt) {
      if (!this.unten.has(knopf)) this.frisch.push(...was);
      was.forEach((t) => this.gehalten.add(t));
    }
    this.unten = jetzt;
  }
}
