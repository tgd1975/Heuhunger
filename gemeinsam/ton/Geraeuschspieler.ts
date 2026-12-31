import daten from '../daten/geraeusche.json';
import { spieleKlang } from './klang';
import type { Klang } from './typen';

const GERAEUSCHE: Record<string, Klang> = { ...daten };
const ABSTAND = 0.06;

/** Was ein Spiel an eigenen Geräuschen mitbringt. Gleiche Namen ersetzen die vorhandenen. */
export function ergaenzeGeraeusche(mehr: Record<string, Klang>): void {
  Object.assign(GERAEUSCHE, mehr);
}

/** Spielt Klangrezepte und verhindert, dass sich gleiche Geräusche stapeln. */
export class Geraeuschspieler {
  private readonly zuletzt = new Map<string, number>();

  constructor(
    private readonly kontext: BaseAudioContext,
    private readonly ziel: AudioNode,
  ) {}

  /** Unbekannte Namen bleiben still. */
  spiele(name: string, t = this.kontext.currentTime): void {
    if (Object.hasOwn(GERAEUSCHE, name)) this.spieleRezept(name, GERAEUSCHE[name], t);
  }

  spieleRezept(name: string, klang: Klang, t = this.kontext.currentTime): void {
    if (t - (this.zuletzt.get(name) ?? -Infinity) < (klang.abstand ?? ABSTAND)) return;
    this.zuletzt.set(name, t);
    spieleKlang(this.kontext, this.ziel, klang, t);
  }
}
