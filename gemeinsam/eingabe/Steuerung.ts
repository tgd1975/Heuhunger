import type { Geraet, Quelle, Taste } from './Quelle';

/** Fasst die Quellen einer Person zusammen. Jedes Spiel macht daraus die Eingabe für seine Welt. */
export class Steuerung {
  letztes: Geraet = window.matchMedia('(pointer: coarse)').matches ? 'touch' : 'tastatur';
  private readonly gehalten = new Set<Taste>();
  private readonly frisch = new Set<Taste>();

  constructor(private readonly quellen: Quelle[]) {}

  /** Einmal je Bild, bevor nach Tasten gefragt wird. */
  lies(): void {
    this.gehalten.clear();
    for (const q of this.quellen) {
      q.aktualisiere();
      q.gehalten.forEach((t) => this.gehalten.add(t));
      const neue = q.nimmFrische();
      if (neue.length) this.letztes = q.geraet;
      neue.forEach((t) => this.frisch.add(t));
    }
  }

  /** Ein ganz kurzer Tipp zählt wenigstens einen Schritt lang als gehalten. */
  protected da(t: Taste): boolean {
    return this.gehalten.has(t) || this.frisch.has(t);
  }

  protected neu(t: Taste): boolean {
    return this.frisch.has(t);
  }

  /** Verbraucht einen frischen Druck, für Menüs. */
  nimm(t: Taste): boolean {
    return this.frisch.delete(t);
  }

  /** Verbraucht alles Frische und sagt, ob etwas dabei war: „beliebige Taste“. */
  nimmIrgendeine(): boolean {
    const etwas = this.frisch.size > 0;
    this.frisch.clear();
    return etwas;
  }

  /** Beim Wechsel zwischen Spiel und Menü, damit kein alter Druck nachwirkt. */
  leere(): void {
    this.quellen.forEach((q) => q.nimmFrische());
    this.frisch.clear();
  }
}
