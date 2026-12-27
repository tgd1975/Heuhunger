import type { Eingabe } from '../welt/typen';
import type { Geraet, Quelle, Taste } from './Quelle';

/** Fasst die Quellen einer Person zusammen. */
export class Steuerung {
  letztes: Geraet = window.matchMedia('(pointer: coarse)').matches ? 'touch' : 'tastatur';
  private readonly gehalten = new Set<Taste>();
  private readonly frisch = new Set<Taste>();

  constructor(private readonly quellen: Quelle[]) {}

  /** Einmal je Bild, bevor `schritt` oder `nimm` gefragt werden. */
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

  /**
   * Eingabe für genau einen Simulationsschritt. Nur der erste nach einem Druck bekommt ihn als neu.
   * Gibt es in einem Bild keinen Schritt, bleibt der Druck liegen und geht nicht verloren.
   */
  schritt(): Eingabe {
    // Ein ganz kurzer Tipp zählt wenigstens einen Schritt lang als gehalten.
    const da = (t: Taste): boolean => this.gehalten.has(t) || this.frisch.has(t);
    const e: Eingabe = {
      links: da('links'),
      rechts: da('rechts'),
      runter: da('runter'),
      sprung: da('sprung'),
      niesen: da('niesen'),
      neu: { sprung: this.frisch.has('sprung'), niesen: this.frisch.has('niesen') },
    };
    for (const t of ['links', 'rechts', 'runter', 'hoch', 'sprung', 'niesen'] as const) this.frisch.delete(t);
    return e;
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
