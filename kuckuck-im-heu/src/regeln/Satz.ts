import links from '../../daten/tastensaetze/links.json';
import pfeile from '../../daten/tastensaetze/pfeile.json';
import rechts from '../../daten/tastensaetze/rechts.json';
import regeln from '../../daten/regeln.json';
import type { Taste } from './typen';

export type Finger = 'ring' | 'mittel' | 'zeige' | 'daumen';
export type Kappe = 'schmal' | 'breit' | 'leer';

export interface Tastenangabe {
  /** KeyboardEvent.code: die Lage auf der Tastatur, nicht der Buchstabe */
  code: string;
  /** Mitte des Lochs im Bild */
  ort: [number, number];
  /** Spalte und Reihe im kleinen Tastaturbild */
  raster: [number, number];
  finger: Finger;
  kappe?: Kappe;
  /** Fünfmal hintereinander löst sie unter Windows die Einrastfunktion aus */
  einrasten?: boolean;
}

interface Satzdaten {
  id: string;
  /** Welcher Heuhaufen dazu gehört */
  heu: string;
  tasten: Record<Taste, Tastenangabe>;
  /** Fehlt, wo man nicht mit der Leertaste springt */
  leertaste?: Tastenangabe;
  /** Lauftasten für Stufe 3 und was daneben noch zu drücken geht */
  halten: Record<Taste, Taste[]>;
  /** Hier warten die Finger */
  grundstellung: Taste[];
}

export const LEERTASTE: Taste = 'LEER';
const DATEN = [links, pfeile, rechts] as unknown as Satzdaten[];
export const SAETZE = DATEN.map((s) => s.id);

/** Ein Tastensatz, auf Wunsch mit Leertaste. */
export class Satz {
  readonly heu: string;
  readonly mitLeertaste: boolean;
  readonly angaben: Record<Taste, Tastenangabe>;
  readonly tasten: Taste[];
  readonly grundstellung: Taste[];
  private readonly daten: Satzdaten;

  constructor(
    readonly id: string,
    leertaste = false,
  ) {
    this.daten = DATEN.find((s) => s.id === id) ?? DATEN[0];
    const { heu, tasten, leertaste: leer, grundstellung } = this.daten;
    this.heu = heu;
    this.mitLeertaste = leertaste && leer !== undefined;
    this.angaben = this.mitLeertaste ? { ...tasten, [LEERTASTE]: leer! } : tasten;
    this.tasten = Object.keys(this.angaben);
    this.grundstellung = this.mitLeertaste ? [...grundstellung, LEERTASTE] : grundstellung;
  }

  static kannLeertaste(id: string): boolean {
    return DATEN.find((s) => s.id === id)?.leertaste !== undefined;
  }

  /** Unter diesem Namen liegt der Spielstand. Der erste Satz ohne Leertaste heißt aus alter Gewohnheit nur nach der Stufe. */
  kennung(stufe: string): string {
    const satz = this.id + (this.mitLeertaste ? '+leer' : '');
    return satz === SAETZE[0] ? stufe : `${satz}/${stufe}`;
  }

  /** Löcher, die gleich daneben liegen. */
  nachbarn(t: Taste): Taste[] {
    const [x, y] = this.angaben[t].ort;
    return this.tasten.filter((n) => n !== t && Math.hypot(this.angaben[n].ort[0] - x, this.angaben[n].ort[1] - y) <= regeln.nachbarPixel);
  }

  get haltbar(): Taste[] {
    return Object.keys(this.daten.halten);
  }

  /** Was man drücken kann, während `t` gehalten wird. Der Daumen ist immer frei. */
  neben(t: Taste): Taste[] {
    const dazu = this.daten.halten[t] ?? this.tasten;
    return this.mitLeertaste ? [...dazu, LEERTASTE] : dazu;
  }

  zuCode(code: string): Taste | undefined {
    return this.tasten.find((t) => this.angaben[t].code === code);
  }
}
