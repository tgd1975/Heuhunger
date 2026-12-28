/** Was in jedem Spiel und in den Menüs vorkommt. Dazu hat jedes Spiel eigene Tasten, etwa „niesen“. */
export type Menuetaste = 'links' | 'rechts' | 'hoch' | 'runter' | 'pause' | 'ok' | 'zurueck';
/** Tasten heißen nach dem, was sie tun. Welche es gibt, sagt die Belegung des Spiels. */
export type Taste = string;
export type Geraet = 'tastatur' | 'gamepad' | 'touch';

/** Eine Eingabequelle: gehaltene Tasten und die, die seit dem letzten Fragen neu dazugekommen sind. */
export abstract class Quelle {
  readonly gehalten = new Set<Taste>();
  protected frisch: Taste[] = [];

  constructor(readonly geraet: Geraet) {}

  /** Einmal je Bild. Wer selbst Ereignisse bekommt, braucht das nicht. */
  aktualisiere(): void {}

  nimmFrische(): Taste[] {
    const liste = this.frisch;
    this.frisch = [];
    return liste;
  }
}
