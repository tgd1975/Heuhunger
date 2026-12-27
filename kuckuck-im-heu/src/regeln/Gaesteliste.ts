import regeln from '../../daten/regeln.json';
import { gewichte, ziehe } from './gewichtung';
import { LEERTASTE, type Satz } from './Satz';
import type { Tastenstand } from './statistik';
import type { Gastart, Taste, Zufall } from './typen';

export interface Einladung {
  wer: Gastart;
  taste: Taste;
  /** Für diesen Gast muss man die Taste halten */
  halten?: boolean;
}

export interface Lage {
  zeit: number;
  frei: Taste[];
  /** Wer noch irgendwo zu sehen ist. Jeden gibt es nur einmal. */
  da: Gastart[];
  stand: Tastenstand;
  /** Diese Taste wird gerade gehalten: Es kommen nur Tasten dran, die daneben noch gehen */
  gehalten?: Taste;
}

const { gaeste: G, zuZweit: Z } = regeln;
/** Danach ginge sich das lange Blatt nicht mehr aus. */
const LETZTES_HALTEN = regeln.rundeMs - Z.haeltMs - Z.wartetMs / 2;

/** Entscheidet, wer als Nächstes wo herausschaut. */
export class Gaesteliste {
  private zuletzt?: Einladung;
  /** Brownie verschwindet hier und will nebenan wieder heraus */
  private browniesLoch?: Taste;
  private bisHalten: number;

  constructor(
    private readonly zuZweit: boolean,
    private readonly satz: Satz,
    private readonly zufall: Zufall,
  ) {
    this.bisHalten = this.gaesteDavor();
  }

  /** Brownie taucht gleich ab. Liefert, ob sie danach nebenan wiederkommt. */
  brownieGeht(taste: Taste): boolean {
    if (this.zufall() >= G.brownie.nachbarChance) return false;
    this.browniesLoch = taste;
    return true;
  }

  /** Niemand, wenn alle noch beschäftigt sind. */
  naechster(lage: Lage): Einladung | undefined {
    const erlaubt = lage.gehalten ? this.satz.neben(lage.gehalten) : this.satz.tasten;
    const frei = lage.frei.filter((t) => erlaubt.includes(t));
    const ohneLetzte = frei.filter((t) => t !== this.zuletzt?.taste);
    const wahl = this.waehle(lage, ohneLetzte.length ? ohneLetzte : frei);
    if (!wahl) return undefined;
    this.browniesLoch = undefined;
    this.zuletzt = wahl;
    return wahl;
  }

  private waehle(lage: Lage, frei: Taste[]): Einladung | undefined {
    const moeglich = (['muffin', 'brownie'] as const).filter((w) => !lage.da.includes(w));
    if (!moeglich.length) return undefined;
    const brownieDa = !moeglich.includes('brownie');
    const gewicht = gewichte(lage.stand);
    // Laufen und springen gehört zusammen.
    if (lage.gehalten && this.satz.mitLeertaste) gewicht[LEERTASTE] *= Z.leertasteGewicht;
    const nebenan = this.browniesLoch && !brownieDa ? this.satz.nachbarn(this.browniesLoch).filter((t) => frei.includes(t)) : [];
    if (nebenan.length) return { wer: 'brownie', taste: ziehe(nebenan, gewicht, this.zufall) };
    if (this.zuZweit && !brownieDa && lage.zeit < LETZTES_HALTEN && this.bisHalten-- <= 0) {
      const haltbar = this.satz.haltbar.filter((t) => lage.frei.includes(t));
      if (haltbar.length) {
        this.bisHalten = this.gaesteDavor();
        return { wer: 'brownie', taste: ziehe(haltbar, gewicht, this.zufall), halten: true };
      }
    }
    if (lage.zeit >= G.roboter.abMs && !lage.da.includes('roboter') && this.zuletzt?.wer !== 'roboter' && this.zufall() < G.roboter.chance) {
      return { wer: 'roboter', taste: frei[Math.floor(this.zufall() * frei.length)] };
    }
    return { wer: moeglich[Math.floor(this.zufall() * moeglich.length)], taste: ziehe(frei, gewicht, this.zufall) };
  }

  private gaesteDavor(): number {
    return Z.gaesteDavorMin + Math.floor(this.zufall() * (Z.gaesteDavorMax - Z.gaesteDavorMin + 1));
  }
}
