import type { Spielfigur } from '../Spielfigur';
import type { Stoerart } from '../typen';

let nummer = 0;

/** Jemand, der außer dem Regen ins Zimmer kommt und vor dem man ausweichen muss. */
export abstract class Stoerer {
  readonly nr = ++nummer;
  abstract readonly art: Stoerart;
  /** Schritte seit der Ankündigung */
  zeit = 0;

  constructor(
    public x: number,
    public y: number,
  ) {}

  /** Hat er sich nur angekündigt, oder ist er schon unterwegs? */
  abstract get unterwegs(): boolean;
  /** Ist er wieder fort? */
  abstract get weg(): boolean;
  /** Erwischt er die Figur oder ihren Korb? */
  abstract trifft(f: Spielfigur): boolean;

  schritt(): void {
    this.zeit++;
  }
}
