import werte from '../../daten/werte.json';
import { Blattregen } from './Blattregen';
import { lektionen, woerter } from './lektionen';
import { wortgewicht, type Tastenwerte } from './tastenwerte';
import { ziehe, type Zufall } from './zufall';

const W = werte.sturm;

/** Alle Wörter ohne Leerzeichen bis zu dieser Lektion. */
export function sturmwoerter(bis: number): string[] {
  return [...new Set(lektionen.slice(0, bis).flatMap((l) => woerter(l.nr)))].filter((w) => !w.includes(' '));
}

/**
 * Salatsturm: Mit jedem Blatt fällt es schneller, die Wörter werden länger. Ist Muffin satt, ist Schluss.
 * Groß und Klein zählt nie, es geht ums Tempo.
 */
export class Sturm extends Blattregen {
  private readonly alle: string[];
  private readonly laengstes: number;
  private zuletzt: string[] = [];

  constructor(geschafftBis: number, tasten: Tastenwerte, zufall: Zufall) {
    super(false, tasten, zufall, W.fallzeitMs, W.abstand);
    this.alle = sturmwoerter(geschafftBis);
    this.laengstes = Math.min(W.laenge.hoechstens, Math.max(...this.alle.map((w) => w.length)));
  }

  get fertig(): boolean {
    return this.gefressen >= W.satt;
  }

  /** Wie satt Muffin schon ist. */
  get anteil(): number {
    return this.gefressen / W.satt;
  }

  protected get kommtNoch(): boolean {
    return !this.fertig;
  }

  protected override beiBlatt(): void {
    this.fallzeit = Math.max(W.kuerzestens, this.fallzeit * W.jeBlatt);
  }

  protected waehleWort(): string {
    const { start, jeBlaetter, spanne } = W.laenge;
    const bis = Math.min(this.laengstes, start + Math.floor(this.gefallen / jeBlaetter));
    const passend = this.alle.filter((w) => w.length <= bis && w.length >= bis - spanne);
    const frisch = passend.filter((w) => !this.zuletzt.includes(w));
    const frei = frisch.filter((w) => !this.istBelegt(w));
    const auswahl = [frei, frisch, passend].find((l) => l.length)!;
    const wort = ziehe(auswahl, (w) => wortgewicht(w, this.tasten), this.zufall);
    this.zuletzt = [wort, ...this.zuletzt].slice(0, W.ohneWiederholung);
    return wort;
  }
}
