import werte from '../../daten/werte.json';
import { Blattregen } from './Blattregen';
import { zaehltGross } from './lektionen';
import type { Tastenwerte } from './tastenwerte';
import { vorrat, waehleEintraege } from './Woerter';
import type { Zufall } from './zufall';

const W = werte.regen;

/**
 * Salatregen in der Lektion: wenige Blätter, kurze Wörter. Verloren geht nichts.
 * Wer nicht nachkommt, bekommt es langsamer. Schneller als am Anfang wird es nie.
 */
export class Regen extends Blattregen {
  private offen: string[] = [];

  /** @param fallzeit Startwert in Millisekunden, meist vom letzten Mal. */
  constructor(private readonly nr: number, tasten: Tastenwerte, zufall: Zufall, fallzeit: number = W.fallzeitMs) {
    super(zaehltGross(nr), tasten, zufall, begrenzt(fallzeit), W.abstand);
  }

  get fertig(): boolean {
    return !this.kommtNoch && !this.blaetter.length;
  }

  get anteil(): number {
    return (this.gefangen + this.gefressen) / W.blaetter;
  }

  protected get kommtNoch(): boolean {
    return this.gefallen < W.blaetter;
  }

  protected override beiFang(): void {
    this.fallzeit = begrenzt(this.fallzeit * W.gefangen);
  }

  protected override beiLandung(): void {
    this.fallzeit = begrenzt(this.fallzeit * W.gelandet);
  }

  /** Nie zwei Blätter mit demselben Anfangsbuchstaben, solange es anders geht. */
  protected waehleWort(): string {
    if (!this.offen.length) {
      const unpassend = vorrat(this.nr).map((e) => e.text).filter((t) => t.length > W.hoechstensZeichen || t.includes(' '));
      this.offen = waehleEintraege(this.nr, W.blaetter, this.tasten, this.zufall, unpassend).map((e) => e.text);
    }
    const i = this.offen.findIndex((w) => !this.istBelegt(w));
    return this.offen.splice(Math.max(0, i), 1)[0];
  }
}

function begrenzt(ms: number): number {
  return Math.min(W.laengstens, Math.max(W.kuerzestens, ms));
}
