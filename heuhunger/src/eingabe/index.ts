import belegung from '../../daten/belegung.json';
import { Beruehrung } from './Beruehrung';
import { Spielpad } from './Spielpad';
import { Steuerung } from './Steuerung';
import { Tastatur } from './Tastatur';

export const tastatur = new Tastatur();
export const beruehrung = new Beruehrung();
/** Heute eine Person mit allen Geräten. */
export const steuerung = new Steuerung([tastatur, new Spielpad(), beruehrung]);

/** Ersetzt {springen} und Ähnliches durch die Taste am zuletzt benutzten Gerät. */
export function mitTasten(text: string): string {
  const namen = belegung.namen[steuerung.letztes] as Record<string, string>;
  return text.replace(/\{(\w+)\}/g, (ganz, name: string) => (name in namen ? `[${namen[name]}]` : ganz));
}
