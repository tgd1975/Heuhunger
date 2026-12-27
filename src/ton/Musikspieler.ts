import daten from '../../daten/musik.json';
import { Durchlauf } from './Durchlauf';
import { lesePartitur, type Orchester } from './partitur';
import type { Stueck } from './typen';

const STUECKE: Record<string, Stueck> = daten.stuecke;
const ORCHESTER: Orchester = daten;

const VORLAUF = 0.25;
const AUSBLENDEN = 0.3;
const PAUSE_BEIM_WECHSEL = 0.2;
const ANLAUF = 0.03;

export function kenntStueck(name: string): boolean {
  return Object.hasOwn(STUECKE, name);
}

/** Spielt immer höchstens ein Stück. `plane` muss regelmäßig aufgerufen werden, öfter als VORLAUF. */
export class Musikspieler {
  private durchlauf: Durchlauf | undefined;
  private name: string | undefined;

  constructor(
    private readonly kontext: BaseAudioContext,
    private readonly ziel: AudioNode,
  ) {}

  starte(name: string): void {
    if (name === this.name) return;
    const warte = this.durchlauf ? PAUSE_BEIM_WECHSEL : ANLAUF;
    this.stoppe();
    this.name = name;
    this.durchlauf = new Durchlauf(this.kontext, this.ziel, lesePartitur(STUECKE[name], ORCHESTER), this.kontext.currentTime + warte);
    this.plane();
  }

  stoppe(): void {
    this.durchlauf?.blendeAus(AUSBLENDEN);
    this.durchlauf = undefined;
    this.name = undefined;
  }

  plane(bis = this.kontext.currentTime + VORLAUF): void {
    this.durchlauf?.plane(bis);
  }
}
