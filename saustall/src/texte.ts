import texte from '../daten/texte.json';

export { texte };

/** Setzt eine Zahl oder ein Wort an die Stelle von {n}. */
export function mit(text: string, n: number | string): string {
  return text.replace('{n}', String(n));
}
