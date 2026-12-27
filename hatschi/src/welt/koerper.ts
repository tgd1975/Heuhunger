import type { Karte } from './Karte';
import { FELD, HOCH } from './werte';

/** Ein Kasten mit Fußpunkt (x, y), der an Mauern anstößt und auf Brettern steht. */
export interface Koerper {
  x: number;
  y: number;
  vx: number;
  vy: number;
  halb: number;
  hoehe: number;
  amBoden: boolean;
}

/** Liefert, ob eine Mauer im Weg war. */
export function bewegeX(k: Koerper, karte: Karte): boolean {
  if (!k.vx) return false;
  k.x += k.vx;
  const spalte = Math.floor((k.x + Math.sign(k.vx) * k.halb - (k.vx > 0 ? 0.01 : 0)) / FELD);
  for (let z = Math.floor((k.y - k.hoehe) / FELD); z <= Math.floor((k.y - 0.01) / FELD); z++) {
    if (!karte.fest(spalte, z)) continue;
    k.x = k.vx > 0 ? spalte * FELD - k.halb : (spalte + 1) * FELD + k.halb;
    k.vx = 0;
    return true;
  }
  return false;
}

function spalten(k: Koerper): number[] {
  const von = Math.floor((k.x - k.halb) / FELD);
  const bis = Math.floor((k.x + k.halb - 0.01) / FELD);
  return Array.from({ length: bis - von + 1 }, (_, i) => von + i);
}

/** Bretter tragen nur, wer von oben kommt. Mauern halten auch nach oben auf. */
export function bewegeY(k: Koerper, karte: Karte): void {
  const vorher = k.y;
  k.y += k.vy;
  k.amBoden = false;
  if (k.vy < 0) {
    const zeile = Math.floor((k.y - k.hoehe) / FELD);
    // Durch ein Loch in der Decke kommt man herein, aber nicht hinaus.
    const zuHoch = k.y - k.hoehe < 0;
    if (!zuHoch && !spalten(k).some((s) => karte.fest(s, zeile))) return;
    k.y = Math.min(vorher, (zuHoch ? 0 : (zeile + 1) * FELD) + k.hoehe);
    k.vy = 0;
    return;
  }
  const zeile = Math.floor(k.y / FELD);
  const oben = zeile * FELD;
  if (vorher > oben + 0.01 || !spalten(k).some((s) => karte.traegt(s, zeile))) return;
  // Nur die Oberkante trägt: Mitten in einer Mauer steht niemand.
  if (karte.verbaut(k.x, oben, k.halb, 1)) return;
  k.y = oben;
  k.vy = 0;
  k.amBoden = true;
}

/** Wer unten hinausfällt, kommt oben wieder herein. */
export function laufeUm(k: Koerper): boolean {
  if (k.y - k.hoehe <= HOCH) return false;
  k.y -= HOCH + k.hoehe;
  return true;
}
