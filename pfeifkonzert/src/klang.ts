import GERAEUSCHE from '../daten/geraeusche.json';
import MUSIK from '../daten/musik.json';
import {
  daempfeMusik,
  ergaenzeGeraeusche,
  ergaenzeMusik,
  geraeusch,
  haltMusikVorAntwort,
  schieferTon,
  stabton,
  starteMusik,
  stimmeKlangstaebe,
  stoppeMusik,
  type Zusaetze,
} from '../../gemeinsam/ton';
import { KLANGSTAEBE } from '../../gemeinsam/ton/partitur';

/** Alles, was Pfeifkonzert vom Ton braucht, läuft hier durch. */
ergaenzeMusik(MUSIK as unknown as Parameters<typeof ergaenzeMusik>[0]);
ergaenzeGeraeusche(GERAEUSCHE as unknown as Parameters<typeof ergaenzeGeraeusche>[0]);

const WANN = MUSIK.wann as unknown as Record<string, Zusaetze & { stueck: string }>;

/** So lange bleibt die Musik nach dem Pfeifen leise. */
const DAEMPFEN_MS = 2000;

export { geraeusch, haltMusikVorAntwort, schieferTon, stabton };

/**
 * Die Musik zum Ort, und wie leise sie gerade ist: beim Pfeifen auf ein Viertel, solange etwas vorsummt ganz still.
 */
export class Musikregie {
  private ort?: string | null;
  private bisLaut = 0;
  private gedaempft: 'nein' | 'leise' | 'still' = 'nein';
  private staebe = KLANGSTAEBE.length;

  spiele(ort: string | null): void {
    if (ort === this.ort) return;
    this.ort = ort;
    const e = ort ? WANN[ort] : undefined;
    if (e) starteMusik(e.stueck, e);
    else stoppeMusik();
  }

  /** Nur die Stäbe, die in der Uhr hängen, klingen mit. */
  stimme(anzahl: number): void {
    if (anzahl === this.staebe) return;
    this.staebe = anzahl;
    stimmeKlangstaebe(anzahl);
  }

  /** Beim Verlassen des Spiels: Was nur dort gilt, kommt nicht mit in Titel und Figurenwahl. */
  loese(): void {
    // Auch dasselbe Stück beginnt danach neu, nach dem Anhalten liefe es sonst nicht mehr.
    this.ort = undefined;
    this.bisLaut = 0;
    this.gedaempft = 'nein';
    daempfeMusik(false);
    this.stimme(KLANGSTAEBE.length);
  }

  /** Nach dem Anhalten beginnt dasselbe Stück nicht von selbst wieder. */
  angehalten(): void {
    this.bisLaut = 0;
  }

  gepfiffen(jetzt: number): void {
    this.bisLaut = jetzt + DAEMPFEN_MS;
  }

  stelle(jetzt: number, summt: boolean): void {
    const soll = summt ? 'still' : jetzt < this.bisLaut ? 'leise' : 'nein';
    if (soll === this.gedaempft) return;
    this.gedaempft = soll;
    if (soll === 'still') daempfeMusik(true, 0);
    else daempfeMusik(soll === 'leise');
  }
}

/** Eine für alle Szenen, damit die Musik beim Wechsel weiterläuft. */
export const musik = new Musikregie();
