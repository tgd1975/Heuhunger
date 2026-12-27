import belegung from '../../daten/belegung.json';
import knoepfe from '../../daten/knoepfe.json';
import { Beruehrung } from './Beruehrung';
import { Spielpad } from './Spielpad';
import { Steuerung } from './Steuerung';
import { Tastatur } from './Tastatur';

export const beruehrung = new Beruehrung();

/** Alle Geräte zusammen: allein und in Menüs. */
export const steuerung = new Steuerung([new Tastatur(belegung.allein), new Spielpad(), beruehrung.allein]);

/** Zu zweit: links und rechts am selben Gerät, dazu je ein Gamepad. */
export const plaetze = [
  new Steuerung([new Tastatur(belegung.links), new Spielpad(0), beruehrung.haelften.links]),
  new Steuerung([new Tastatur(belegung.rechts), new Spielpad(1), beruehrung.haelften.rechts]),
];

export const TOUCH = window.matchMedia('(pointer: coarse)').matches;

/** Am Handy verdecken zwei Knopffelder das halbe Bild. */
export const HANDY = TOUCH && Math.min(window.screen.width, window.screen.height) < knoepfe.tabletAb;

/** Ersetzt {springen} und Ähnliches durch die Taste am zuletzt benutzten Gerät. */
export function mitTasten(text: string, zuZweit: boolean): string {
  const namen: Record<string, string> = zuZweit && steuerung.letztes === 'tastatur' ? belegung.namenZuZweit : belegung.namen[steuerung.letztes];
  return text.replace(/\{(\w+)\}/g, (ganz, name: string) => (name in namen ? `[${namen[name]}]` : ganz));
}
