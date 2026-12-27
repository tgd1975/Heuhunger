import schrift from '../../daten/schrift.json';

/** Die Schrift zum Tippen: mit Kleinbuchstaben, Umlauten und scharfem S. */
const zeichen = schrift.zeichen as Record<string, string[]>;
export const HOEHE = schrift.hoehe;

export function glyphe(z: string): string[] {
  return zeichen[z] ?? zeichen[' '];
}

export function breite(text: string): number {
  return Math.max(0, [...text].reduce((b, z) => b + glyphe(z)[0].length + 1, -1));
}

export interface Zeile {
  von: number;
  bis: number;
}

/** Bricht an Leerzeichen um. Das Leerzeichen am Zeilenende gehört noch zur Zeile. */
export function umbruch(text: string, platz: number): Zeile[] {
  const zeilen: Zeile[] = [];
  let von = 0;
  let ende = 0;
  while (ende < text.length) {
    const leer = text.indexOf(' ', ende);
    const naechstes = leer < 0 ? text.length : leer + 1;
    if (ende > von && breite(text.slice(von, naechstes).trimEnd()) > platz) {
      zeilen.push({ von, bis: ende });
      von = ende;
    }
    ende = naechstes;
  }
  if (von < text.length) zeilen.push({ von, bis: text.length });
  return zeilen;
}

export function maleZeichen(stift: CanvasRenderingContext2D, z: string, x: number, y: number, farbe: string): void {
  stift.fillStyle = farbe;
  glyphe(z).forEach((reihe, dy) => {
    for (const lauf of reihe.matchAll(/#+/g)) stift.fillRect(x + lauf.index, y + dy, lauf[0].length, 1);
  });
}
