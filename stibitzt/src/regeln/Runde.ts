import regeln from '../../daten/regeln.json';
import { Coup } from './Coup';
import { Knacken } from './Knacken';
import { Kurbeln } from './Kurbeln';
import { Leuchten } from './Leuchten';
import { stueckpunkte } from './punkte';
import { klemme } from './rechnen';
import { Schleichen } from './Schleichen';
import { Schnappen } from './Schnappen';
import { Tragen } from './Tragen';
import type { Ereignis, Griff, Griffart, Ort, Rundenart, Umfeld, Zufall } from './typen';
import { WERTE } from './werte';

const GRIFFE: Record<Griffart, new (umfeld: Umfeld) => Griff> = {
  schnappen: Schnappen,
  schleichen: Schleichen,
  tragen: Tragen,
  leuchten: Leuchten,
  knacken: Knacken,
  kurbeln: Kurbeln,
};
const { laerm: L, schwierigkeit: S, coup: C } = regeln;

/** Was in einer Spielart daneben ging und wie lange sie dran war, ohne Licht und Ansage */
export interface Bilanz {
  fehl: number;
  ms: number;
}

/**
 * Eine Runde: Zeit, Lärm, Punkte und wie knifflig es gerade ist. Ohne Bild und Ton.
 * Allein bleibt es bei einer Spielart, im großen Coup wechselt sie samt Griff.
 */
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
  /** Was gerade gespielt wird */
  spielart: Griffart;
  griff: Griff;
  /** So lange steht im Coup noch da, was jetzt dran ist: Die Uhr steht, und nichts zählt */
  ansageMs = 0;
  /** Davor, wenn genug geholt ist: So lange sieht man noch zu, auch da steht die Uhr, und nichts zählt */
  ausklangMs = 0;
  /** Zu jedem geholten Stück: Zeit, ruhige Hand und in welcher Spielart, in derselben Reihenfolge */
  readonly zeiten: number[] = [];
  readonly ruhe: number[] = [];
  readonly geholt: Griffart[] = [];
  readonly bilanz: Partial<Record<Griffart, Bilanz>> = {};
  private readonly coup?: Coup;
  /** Die erste Ansage kommt mit dem ersten Schritt, so wie jede weitere */
  private anzusagen = false;
  /** Was in dieser Runde schon angesagt war */
  private readonly angesagt = new Set<Griffart>();
  private ereignisse: Ereignis[] = [];

  constructor(
    readonly art: Rundenart,
    readonly zufall: Zufall,
    /** Wo die letzte Runde aufgehört hat, 0 bis 1 */
    koennen = 0,
    /** Wo die Maus gerade ist, falls man es schon weiß. Die Spielart richtet sich beim Anlegen danach. */
    zeiger?: Ort,
    /** Im Coup: So lange steht die erste Ansage einer Spielart, die man noch nicht kennt. Die anderen erkennt man gleich. */
    private readonly lesezeiten: Partial<Record<Griffart, number>> = {},
  ) {
    if (zeiger) this.zeiger = zeiger;
    this.schwierigkeit = klemme(koennen * S.mitnehmen, 0, 1);
    if (art === 'coup') {
      this.coup = new Coup(zufall);
      this.anzusagen = true;
    }
    this.spielart = art === 'coup' ? this.coup!.spielart : art;
    if (this.coup) this.ansageMs = this.ansagedauer();
    this.griff = new GRIFFE[this.spielart](this);
  }

  get ausklingt(): boolean {
    return this.ausklangMs > 0;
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
    if (this.ansageMs > 0) {
      if (this.anzusagen) this.sageAn();
      this.ansageMs -= ms;
      return;
    }
    if (this.ausklangMs > 0 && (this.ausklangMs -= ms) > 0) return;
    // Nie mitten in einer Meldung wechseln, die Spielart ist dann noch nicht fertig. Und nicht bei Licht.
    if (this.wechselt && this.coup!.faellig && this.licht <= 0) return this.wechsle(this.coup!);
    this.coup?.vergeht(ms);
    this.zeit += ms;
    if (this.zeit >= regeln.rundeMs) {
      this.vorbei = true;
      this.griff.unterbrich();
      return this.melde({ art: 'ende' });
    }
    if (this.licht <= 0) {
      this.buche().ms += ms;
      return this.griff.schritt(ms);
    }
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
    this.geholt.push(this.spielart);
    this.coup?.zaehleStueck();
    if (this.wechselt && this.coup!.genug) this.ausklangMs = C.ausklangMs;
    const punkte = stueckpunkte(this.spielart, ms, this.schwierigkeit, this.serie);
    this.punkte += punkte;
    this.passeAn(S.gelungen);
    this.melde({ art: 'gelungen', ort: { x: ort.x, y: ort.y }, punkte, serie: this.serie });
  }

  verpasst(ort: Ort): void {
    this.entwischt++;
    this.buche().fehl++;
    this.serie = 0;
    this.passeAn(S.verpasst);
    this.melde({ art: 'verpasst', ort: { x: ort.x, y: ort.y } });
  }

  klirre(ort: Ort): void {
    this.geklirrt++;
    this.buche().fehl++;
    this.serie = 0;
    this.passeAn(S.klirr);
    this.melde({ art: 'klirr', ort: { x: ort.x, y: ort.y }, laerm: ++this.laerm });
    this.horche();
  }

  /** Lärm. Meistens kein Fehlgriff: Die Serie bleibt, und als Versuch zählt es nicht. */
  fiepe(ort: Ort, wer: string): void {
    this.gefiept++;
    if (WERTE[this.spielart].fiepZaehlt) {
      this.vergeigt++;
      this.buche().fehl++;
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
    return !this.vorbei && this.licht <= 0 && this.ansageMs <= 0 && !this.ausklingt;
  }

  /** Kurz vor Schluss bleibt es bei dem, was gerade am Tisch ist. */
  private get wechselt(): boolean {
    return !!this.coup && regeln.rundeMs - this.zeit >= C.keinWechselUnterMs;
  }

  /** Neue Spielart, neuer Griff. Zuerst die Meldung, damit nichts Neues vor ihr ankommt. */
  private wechsle(coup: Coup): void {
    this.griff.unterbrich();
    this.spielart = coup.weiter();
    this.ansageMs = this.ansagedauer();
    this.sageAn();
    this.griff = new GRIFFE[this.spielart](this);
  }

  private ansagedauer(): number {
    if (this.angesagt.has(this.spielart)) return C.wechselMs;
    this.angesagt.add(this.spielart);
    return Math.max(C.wechselMs, this.lesezeiten[this.spielart] ?? 0);
  }

  private sageAn(): void {
    this.anzusagen = false;
    this.melde({ art: 'wechsel', spielart: this.spielart });
  }

  private buche(): Bilanz {
    return (this.bilanz[this.spielart] ??= { fehl: 0, ms: 0 });
  }

  private passeAn(um: number): void {
    this.schwierigkeit = klemme(this.schwierigkeit + um, 0, 1);
  }
}
