import belegung from '../../daten/belegung.json';
import type { Wer } from '../welt/typen';
import { aktuelleRunde } from '../runde';
import { Beruehrung } from './Beruehrung';
import { Spielpad } from './Spielpad';
import { Steuerung } from './Steuerung';
import { Tastatur } from './Tastatur';

export const tastatur = new Tastatur();
export const beruehrung = new Beruehrung();
/** Alle Geräte zusammen: für eine Person allein und für alle Menüs. */
export const steuerung = new Steuerung([tastatur, new Spielpad(), beruehrung]);

/** Diese Handgriffe kann nur eine der beiden Figuren. */
const NUR: Record<string, Wer> = { kriechen: 'muffin', schauen: 'muffin', maennchen: 'brownie', riechen: 'brownie' };

/**
 * Ersetzt {springen} und Ähnliches durch die Taste am zuletzt benutzten Gerät.
 * Zu zweit sind es die Tasten der Person, die `wer` spielt, ohne `wer` die von beiden.
 */
export function mitTasten(text: string, wer?: Wer): string {
  return text.replace(/\{(\w+)\}/g, (ganz, name: string) => {
    const namen = tastennamen(name, wer);
    return namen.length ? namen.map((n) => `[${n}]`).join(' ODER ') : ganz;
  });
}

function tastennamen(name: string, wer?: Wer): string[] {
  const runde = aktuelleRunde();
  const nenne = (namen: Record<string, string>): string[] => (name in namen ? [namen[name]] : []);
  if (!runde) return nenne(belegung.namen[steuerung.letztes]);
  const einer = NUR[name] ?? wer;
  const personen: Wer[] = einer ? [einer] : ['muffin', 'brownie'];
  return [...new Set(personen.flatMap((w) => nenne(belegung.zuZweit.namen[runde.plaetze[w].art])))];
}
