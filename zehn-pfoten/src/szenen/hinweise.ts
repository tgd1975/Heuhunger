import { t } from '../oberflaeche/texte';
import { istGross, klein, passt } from '../uebung/zeichen';

/** Hilft, wenn es nur an Groß oder Klein liegt. Sonst sagt die Tastatur schon genug. */
export function hinweisZuFehler(soll: string | undefined, ist: string, feststell: boolean): string | undefined {
  if (soll === undefined || soll === ist || !passt(soll, ist, false)) return undefined;
  if (feststell) return t('feststell');
  return t(istGross(soll) ? 'nur_gross' : 'nur_klein');
}

/** Die Tasten, die für dieses Zeichen gebraucht werden. */
export function tastenZu(z: string, genau: boolean): string[] {
  return genau && istGross(z) ? [klein(z), 'umschalt'] : [klein(z)];
}
