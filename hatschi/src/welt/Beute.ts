import type { Blase } from './Blase';
import { Fliegender, Futter } from './Futter';
import type { Kette } from './Kette';
import type { Lurch } from './Lurch';
import type { Spielfigur } from './Spielfigur';
import type { Welt } from './Welt';
import { WERTE } from './werte';
import type { Ort } from './Karte';

const W = WERTE.futter;

/** Was nach dem Platzen durch die Luft fliegt und dann herumliegt. */
export class Beute {
  readonly fliegende: Fliegender[] = [];
  readonly futter: Futter[] = [];
  private nr = 0;

  constructor(private readonly welt: Welt) {
    for (const o of welt.karte.leckerli()) this.lege(o, true);
  }

  lege(ort: Ort, bleibt: boolean): void {
    this.futter.push(Futter.leckerli(this.nr++, ort.x, ort.y, bleibt));
  }

  /** Ein Lurch fliegt davon. Liefert die Punkte dafür, sie sind schon gutgeschrieben. */
  schleudere(g: Lurch, b: Blase, kette: Kette): number {
    const { welt } = this;
    welt.gegner.splice(welt.gegner.indexOf(g), 1);
    this.fliegende.push(new Fliegender(this.nr++, g.art, kette.gegner, kette, b.x, b.y, welt.zufall));
    const punkte = kette.zaehleGegner();
    kette.zuletzt = welt.zeit;
    welt.gutschreibe(kette.wer, punkte);
    return punkte;
  }

  schritt(): void {
    const { karte } = this.welt;
    for (const f of [...this.fliegende]) {
      if (!f.schritt(karte)) continue;
      this.fliegende.splice(this.fliegende.indexOf(f), 1);
      this.futter.push(Futter.vonKette(f));
      this.welt.melde({ art: 'futter', x: f.x, y: f.y });
    }
    for (const f of [...this.futter]) {
      f.schritt(karte);
      if (f.rest <= 0) this.futter.splice(this.futter.indexOf(f), 1);
    }
  }

  /** Gehört, wer es zuerst nimmt. */
  greife(figur: Spielfigur): void {
    for (const f of [...this.futter]) {
      if (!f.bleibt && f.alter < W.reifeZeit) continue;
      if (Math.abs(f.x - figur.x) > W.greifWeite || Math.abs(f.y - 4 - figur.mitteY) > W.greifHoehe) continue;
      this.futter.splice(this.futter.indexOf(f), 1);
      this.welt.gutschreibe(figur.wer, f.punkte);
      this.welt.melde({ art: 'nimmt', wer: figur.wer, was: f.art, punkte: f.punkte, x: f.x, y: f.y });
      if (f.art === 'leckerli') this.welt.zuZweit.holeZurueck();
    }
  }
}
