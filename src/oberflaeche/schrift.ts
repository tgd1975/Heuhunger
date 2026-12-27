import schrift from '../../daten/schrift.json';

const zeichen = schrift.zeichen as Record<string, string[]>;
export const SCHRIFTHOEHE = schrift.hoehe;

/** Die Pixelschrift kennt nur Großbuchstaben und einfache Satzzeichen. */
export function schriftform(text: string): string {
  return text.toUpperCase().replace(/[„“”»«]/g, '"').replace(/[‚‘’]/g, "'").replace(/[–—]/g, '-').replace(/…/g, '...');
}

export function muster(z: string): string[] {
  return zeichen[z] ?? zeichen[' '];
}

export function textbreite(text: string): number {
  return Math.max(1, [...schriftform(text)].reduce((b, z) => b + muster(z)[0].length + 1, -1));
}

/** Bricht an Wortgrenzen um, sodass keine Zeile breiter als `breite` wird. */
export function umbrich(text: string, breite: number): string[] {
  const zeilen: string[] = [];
  let zeile = '';
  for (const wort of text.split(' ')) {
    const versuch = zeile ? `${zeile} ${wort}` : wort;
    if (zeile && textbreite(versuch) > breite) {
      zeilen.push(zeile);
      zeile = wort;
    } else zeile = versuch;
  }
  if (zeile) zeilen.push(zeile);
  return zeilen;
}
