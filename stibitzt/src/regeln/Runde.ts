import regeln from '../../daten/regeln.json';
import { Knacken } from './Knacken';
import { Kurbeln } from './Kurbeln';
import { Leuchten } from './Leuchten';
import { stueckpunkte } from './punkte';
import { klemme } from './rechnen';
import { Schleichen } from './Schleichen';
import { Schnappen } from './Schnappen';
import { Tragen } from './Tragen';
import type { Ereignis, Griff, Griffart, Ort, Umfeld, Zufall } from './typen';
import { WERTE } from './werte';

const GRIFFE: Record<Griffart, new (umfeld: Umfeld) => Griff> = {
  schnappen: Schnappen,
  schleichen: Schleichen,
  tragen: Tragen,
  leuchten: Leuchten,
  knacken: Knacken,
  kurbeln: Kurbeln,
};
const { laerm: L, schwierigkeit: S } = regeln;

/** Eine Runde mit einem Griff: Zeit, Lärm, Punkte und wie knifflig es gerade ist. Ohne Bild und Ton. */
export class Runde implements Umfeld {
  zeit = 0;
  punkte = 0;
  serie = 0;
  laengsteSerie = 0;
  stuecke = 0;
  geklirrt = 0;
  gefiept = 0;
  entwischt = 0;
  /** Fiepen, die auch ein Fehlversuch waren */
  vergeigt = 0;
  /** Wird es zu laut, geht das Licht an */
  laerm = 0;
  /** So lange ist es noch hell */
  licht = 0;
  vorbei = false;
  schwierigkeit: number;
  zeiger: Ort = { x: 160, y: 99 };
  readonly griff: Griff;
  readonly zeiten: number[] = [];
  readonly ruhe: number[] = [];
  private ereignisse: Ereignis[] = [];

  constructor(
    readonly art: Griffart,
    readonly zufall: Zufall,
    /** Wo die letzte Runde aufgehört hat, 0 bis 1 */
    koennen = 0,
    /** Wo die Maus gerade ist, falls man es schon weiß. Die Spielart richtet sich beim Anlegen danach. */
    zeiger?: Ort,
  ) {
    if (zeiger) this.zeiger = zeiger;
    this.schwierigkeit = klemme(koennen * S.mitnehmen, 0, 1);
    this.griff = new GRIFFE[art](this);
  }

  nimmEreignisse(): Ereignis[] {
    return this.ereignisse.splice(0);
  }

  // --- Eingaben ----------------------------------------------------------------

  bewege(ort: Ort): void {
    const von = this.zeiger;
    this.zeiger = ort;
    if (this.wach) this.griff.bewege(von, ort);
  }

  druecke(ort: Ort): void {
    this.bewege(ort);
    if (this.wach) this.griff.druecke(ort);
  }

  lasse(ort: Ort): void {
    this.bewege(ort);
    if (this.wach) this.griff.lasse(ort);
  }

  drueckeRechts(ort: Ort): void {
    this.bewege(ort);
    if (this.wach) this.griff.drueckeRechts?.(ort);
  }

  drehe(rasten: number): void {
    if (this.wach) this.griff.drehe?.(rasten);
  }

  schritt(ms: number): void {
    if (this.vorbei) return;
    this.zeit += ms;
    if (this.zeit >= regeln.rundeMs) {
      this.vorbei = true;
      this.griff.unterbrich();
      return this.melde({ art: 'ende' });
    }
    if (this.licht <= 0) return this.griff.schritt(ms);
    this.licht -= ms;
    if (this.licht > 0) return;
    this.laerm = 0;
    this.melde({ art: 'licht_aus' });
  }

  // --- Was der Griff meldet ------------------------------------------------------

  gelungen(ort: Ort, ms: number, ruhe: number): void {
    this.stuecke++;
    this.serie++;
    this.laengsteSerie = Math.max(this.laengsteSerie, this.serie);
    this.zeiten.push(ms);
    this.ruhe.push(ruhe);
    const punkte = stueckpunkte(this.art, ms, this.schwierigkeit, this.serie);
    this.punkte += punkte;
    this.passeAn(S.gelungen);
    this.melde({ art: 'gelungen', ort: { x: ort.x, y: ort.y }, punkte, serie: this.serie });
  }

  verpasst(ort: Ort): void {
    this.entwischt++;
    this.serie = 0;
    this.passeAn(S.verpasst);
    this.melde({ art: 'verpasst', ort: { x: ort.x, y: ort.y } });
  }

  klirre(ort: Ort): void {
    this.geklirrt++;
    this.serie = 0;
    this.passeAn(S.klirr);
    this.melde({ art: 'klirr', ort: { x: ort.x, y: ort.y }, laerm: ++this.laerm });
    this.horche();
  }

  /** Lärm. Meistens kein Fehlgriff: Die Serie bleibt, und als Versuch zählt es nicht. */
  fiepe(ort: Ort, wer: string): void {
    this.gefiept++;
    if (WERTE[this.art].fiepZaehlt) {
      this.vergeigt++;
      this.serie = 0;
    }
    this.passeAn(S.fiep);
    this.melde({ art: 'fiept', ort: { x: ort.x, y: ort.y }, wer, laerm: ++this.laerm });
    this.horche();
  }

  melde(e: Ereignis): void {
    this.ereignisse.push(e);
  }

  /** War es zu laut, geht das Licht an. */
  private horche(): void {
    if (this.laerm < L.grenze) return;
    this.licht = L.lichtMs;
    this.griff.unterbrich();
    this.melde({ art: 'licht_an' });
  }

  private get wach(): boolean {
    return !this.vorbei && this.licht <= 0;
  }

  private passeAn(um: number): void {
    this.schwierigkeit = klemme(this.schwierigkeit + um, 0, 1);
  }
}
