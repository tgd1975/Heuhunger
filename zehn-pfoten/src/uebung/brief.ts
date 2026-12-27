import brief from '../../daten/brief.json';
import { UMSCHALT } from './tastenwerte';
import { istGross, klein } from './zeichen';

export interface Briefzeichen {
  z: string;
  art: 'da' | 'luecke' | 'leer';
}

/** Der Brief in Absätzen. */
export const absaetze: readonly string[] = [brief.anrede, ...brief.absaetze, brief.gruss];

/** Zum Tippen ein einziger Text, die Absätze trennt ein Leerzeichen. */
export const brieftext = absaetze.join(' ');

/** Was man mit diesen Tasten schon lesen kann. Ohne Umschalttaste bleibt alles klein. */
export function mitLuecken(text: string, tasten: readonly string[]): Briefzeichen[] {
  const mitGross = tasten.includes(UMSCHALT);
  return [...text].map((z) => {
    if (z === ' ') return { z, art: 'leer' };
    if (!tasten.includes(klein(z))) return { z, art: 'luecke' };
    return { z: mitGross ? z : klein(z), art: 'da' };
  });
}

/** Leuchtet dieses Zeichen auf, wenn gerade `taste` dazugekommen ist? */
export function neuDurch(z: string, taste: string): boolean {
  return taste === UMSCHALT ? istGross(z) : klein(z) === taste;
}

/** Anteil der lesbaren Zeichen von 0 bis 1. */
export function lesbar(tasten: readonly string[]): number {
  const zeichen = mitLuecken(brieftext, tasten).filter((b) => b.art !== 'leer');
  return zeichen.filter((b) => b.art === 'da').length / zeichen.length;
}
