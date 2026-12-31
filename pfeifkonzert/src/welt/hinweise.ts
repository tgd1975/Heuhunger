import HINWEISE from '../../daten/hinweise.json';
import WERTE from '../../daten/werte.json';
import type { Raetsel } from '../raeume/typen';
import { BUCHSTABEN, toeneVon } from './melodien';
import type { Zauber } from './typen';
import type { Welt } from './Welt';

type Satz = string | { wer: string; text: string };
type Eintrag = { muffin?: Satz[]; brownie?: Satz[]; loesung?: string };

const eintrag = (id: string): Eintrag | undefined => (HINWEISE as unknown as Record<string, Eintrag>)[id];

/** Wer hängt, hört zuerst einen Satz, dann einen deutlicheren. Ohne Heft macht es danach die andere Figur vor. */
export class Hinweisleiter {
  private bei?: string;
  stufe = 0;
  private fehl = 0;
  private zuletzt = '';
  private seit = 0;
  private stand = '';

  constructor(private readonly w: Welt) {}

  /** Das Rätsel, bei dem man gerade ist */
  aktuell(): Raetsel | undefined {
    return this.w.raetselAlle().find((r) => (r.offen?.(this.w) ?? true) && !r.fertig(this.w));
  }

  fehlversuch(was: string): void {
    if (was !== this.zuletzt) this.fehl++;
    this.zuletzt = was;
  }

  /** Ein Schritt weiter, ohne dass sich am Stand etwas tut (Pfeifkonzert): wieder von vorn warten */
  fortschritt(): void {
    this.neu();
    this.stufe = 0;
  }

  /** Die Lösung fürs Pfeifheft, unter „Nur wenn es sein muss“ */
  loesung(): string | undefined {
    const r = this.aktuell();
    const text = r && eintrag(r.id)?.loesung;
    return text?.replace(/\{(\w+)\}/g, (_, z: string) => toeneVon(this.w.melodien, z as Zauber).map((t) => BUCHSTABEN[t]).join(' '));
  }

  private neu(): void {
    this.fehl = 0;
    this.seit = 0;
    this.zuletzt = '';
  }

  schritt(): void {
    const w = this.w;
    if (w.laeuftSzene && w.erwartet === undefined) return;
    if (w.wartetAufWeiter || w.heft.offen) return;
    const stand = `${w.stand.geloest.length}|${w.stand.merker.join()}`;
    const r = this.aktuell();
    if (r?.id !== this.bei) {
      this.bei = r?.id;
      this.stufe = 0;
      this.neu();
    } else if (stand !== this.stand) this.seit = 0;
    this.stand = stand;
    if (!r) return;
    this.seit++;
    if (this.fehl < WERTE.hinweise.fehlversuche && this.seit < WERTE.hinweise.sekunden * 60) return;
    // Nicht mitten ins Pfeifen oder in einen Spruch hineinreden. Ein liegen gebliebener Ton hält nicht ewig auf.
    const pfeift = w.kasterl.toene.length > 0 && w.t - w.letzterTon < WERTE.hinweise.nach_ton * 60;
    if (pfeift || w.blase) return;
    this.neu();
    if (r.hilf) return r.hilf(w, this.stufe++);
    const passt = !r.nurIn || [r.nurIn].flat().includes(w.raum.id);
    const saetze = passt ? eintrag(r.id)?.[w.wer] : undefined;
    if (this.stufe < 2 && saetze?.[this.stufe]) {
      const satz = saetze[this.stufe];
      this.stufe++;
      if (typeof satz === 'string') w.sprich(w.wer, satz);
      else w.sprich(satz.wer, satz.text);
    } else if (!w.hatHeft && r.vormachen) w.starte(r.vormachen(w));
  }
}
