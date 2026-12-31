import daten from '../daten/musik.json';
import { Durchlauf } from './Durchlauf';
import { antworten, fassung } from './fassung';
import { KLANGSTAEBE, lesePartitur, type Orchester } from './partitur';
import type { Stueck, Zusaetze } from './typen';

const STUECKE: Record<string, Stueck> = { ...daten.stuecke };
const ORCHESTER: Orchester = { instrumente: { ...daten.instrumente }, schlagwerk: { ...daten.schlagwerk } };

const VORLAUF = 0.25;
const AUSBLENDEN = 0.3;
const PAUSE_BEIM_WECHSEL = 0.2;
const ANLAUF = 0.03;
/** Näher als so liegt keine Antwort, die sich noch sauber abfangen lässt. */
const REAKTION = 0.05;
/** Zeitkonstante, mit der die Musik leiser und wieder lauter wird. */
const BLENDE = 0.05;
export const GEDAEMPFT = 0.25;

/** Was ein Spiel an eigener Musik mitbringt. Gleiche Namen ersetzen die vorhandenen. */
export interface Musikdaten extends Partial<Orchester> {
  stuecke?: Record<string, Stueck>;
}

export function ergaenzeMusik(mehr: Musikdaten): void {
  Object.assign(STUECKE, mehr.stuecke);
  Object.assign(ORCHESTER.instrumente, mehr.instrumente);
  Object.assign(ORCHESTER.schlagwerk, mehr.schlagwerk);
}

export function kenntStueck(name: string): boolean {
  return Object.hasOwn(STUECKE, name);
}

/** Spielt immer höchstens ein Stück. `plane` muss regelmäßig aufgerufen werden, öfter als VORLAUF. */
export class Musikspieler {
  private durchlauf: Durchlauf | undefined;
  private name: string | undefined;
  /** die Zusätze des laufenden Stücks, zum Vergleichen */
  private art = '';
  private noten: Stueck | undefined;
  private haengen = KLANGSTAEBE.length;
  /** je Stück: wo es zuletzt vor der Antwort angehalten hat, in Sechzehnteln */
  private readonly angehalten = new Map<string, number>();
  private readonly daempfer: GainNode;

  constructor(
    private readonly kontext: BaseAudioContext,
    ziel: AudioNode,
  ) {
    this.daempfer = kontext.createGain();
    this.daempfer.connect(ziel);
  }

  /** Läuft das Stück mit denselben Zusätzen schon, läuft es weiter; mit anderen an derselben Stelle. */
  starte(name: string, zusaetze: Zusaetze = {}): void {
    const { ab, stueck: _, ...rest } = zusaetze;
    const art = JSON.stringify(rest);
    if (name === this.name && art === this.art) return;
    const gleiches = name === this.name;
    const warte = this.name && !gleiches ? PAUSE_BEIM_WECHSEL : ANLAUF;
    const start = this.kontext.currentTime + warte;
    const noten = fassung(STUECKE[name], zusaetze);
    const sechzehntel = 60 / noten.tempo / 4;
    let stelle = 0;
    if (ab === 'halt') stelle = this.angehalten.get(name) ?? antworten(noten)[0] ?? 0;
    else if (typeof ab === 'number') stelle = ab;
    else if (gleiches && this.durchlauf && this.noten) stelle = (this.durchlauf.stelle(start) * this.noten.tempo * 4) / 60;
    this.stoppe();
    this.name = name;
    this.art = art;
    this.noten = noten;
    this.durchlauf = new Durchlauf(this.kontext, this.daempfer, lesePartitur(noten, ORCHESTER), start, {
      ab: stelle * sechzehntel,
      einmal: zusaetze.einmal,
      laut: zusaetze.laut,
      haengen: this.haengen,
    });
    this.plane();
  }

  stoppe(): void {
    this.durchlauf?.blendeAus(AUSBLENDEN);
    this.durchlauf = undefined;
    this.name = undefined;
  }

  /** Nur die ersten `anzahl` Klangstäbe klingen, auch mitten im Stück. */
  haenge(anzahl: number): void {
    this.haengen = anzahl;
    this.durchlauf?.haenge(anzahl);
  }

  /** Für die Zeit, in der man selber pfeift: leiser, ohne dass das Stück stehen bleibt. */
  daempfe(an: boolean, auf = GEDAEMPFT): void {
    const { gain } = this.daempfer;
    const jetzt = this.kontext.currentTime;
    gain.cancelScheduledValues(jetzt);
    gain.setTargetAtTime(an ? auf : 1, jetzt, BLENDE);
  }

  /**
   * Hält vor der nächsten Antwort der Klangstäbe an und liefert die Sekunden bis dahin. Die Begleitung
   * spielt diesen Takt noch fertig. Ein Stück ohne Klangstäbe hört sofort auf (0).
   */
  halteVorAntwort(): number {
    const { durchlauf, noten, name } = this;
    if (!durchlauf || !noten || !name) return 0;
    const sechzehntel = 60 / noten.tempo / 4;
    const fruehestens = this.kontext.currentTime + REAKTION;
    const [naechste] = antworten(noten)
      .map((a) => ({ a, t: durchlauf.naechstes(a * sechzehntel, fruehestens) }))
      .sort((x, y) => x.t - y.t);
    if (!naechste) {
      this.stoppe();
      return 0;
    }
    const taktanfang = naechste.t - (naechste.a % noten.takt) * sechzehntel;
    // Nach dem ersten Viertel dieses Takts schlägt nichts mehr.
    durchlauf.halte(naechste.t, taktanfang + 4 * sechzehntel, taktanfang + noten.takt * sechzehntel);
    this.angehalten.set(name, naechste.a);
    this.name = undefined;
    return naechste.t - this.kontext.currentTime;
  }

  plane(bis = this.kontext.currentTime + VORLAUF): void {
    this.durchlauf?.plane(bis);
  }
}
