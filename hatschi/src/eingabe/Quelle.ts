/** Alles, was man im Spiel und in den Menüs drücken kann. */
export type Taste = 'links' | 'rechts' | 'hoch' | 'runter' | 'sprung' | 'niesen' | 'pause' | 'ok' | 'zurueck';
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
