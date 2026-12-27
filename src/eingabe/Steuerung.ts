import type { Eingabe } from '../welt/typen';
import type { Geraet, Quelle, Taste } from './Quelle';

/** Fasst die Quellen einer Person zusammen. */
export class Steuerung {
  letztes: Geraet;
  private readonly gehalten = new Set<Taste>();
  private readonly frisch = new Set<Taste>();

  constructor(private readonly quellen: Quelle[]) {
    const grob = window.matchMedia('(pointer: coarse)').matches;
    this.letztes = grob ? 'touch' : 'tastatur';
  }

  /** Einmal pro Bild aufrufen, bevor `schritt` oder `nimm` gefragt werden. */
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
   * Eingabe für genau einen Simulationsschritt. Der erste Schritt nach einem Druck
   * bekommt die Flanke, alle weiteren nicht. Ohne Schritt im Bild bleibt sie liegen.
   */
  schritt(): Eingabe {
    const neu = (t: Taste): boolean => this.frisch.has(t);
    // Ein ganz kurzer Tipp zählt wenigstens einen Schritt lang als gehalten.
    const da = (t: Taste): boolean => this.gehalten.has(t) || this.frisch.has(t);
    const e: Eingabe = {
      links: da('links'),
      rechts: da('rechts'),
      hoch: da('hoch'),
      runter: da('runter'),
      sprung: da('sprung'),
      sinn: da('sinn'),
      fressen: da('fressen'),
      neu: { sprung: neu('sprung'), fressen: neu('fressen'), wechsel: neu('wechsel'), pfiff: neu('pfiff') },
    };
    this.frisch.clear();
    return e;
  }

  /** Ein Druck von anderswo, etwa vom Menüknopf auf der Seite. */
  druecke(t: Taste): void {
    this.frisch.add(t);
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
