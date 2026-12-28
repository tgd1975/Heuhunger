import type { Gatter } from './Dinge';
import type { Figurkoerper } from './Figurkoerper';
import { KACHEL, mitteX, trifft } from './geometrie';
import type { Welt } from './Welt';

/** Regeln dafür, wer wo durch ist: Gatter, die niemanden aussperren, und Level mit getrennten Wegen. */

/** Jede Figur ist bei einem Ziel, egal bei welchem. */
export function alleAmZiel(welt: Welt): boolean {
  const { ziele, figuren } = welt;
  return ziele.length > 0 && figuren.every((f) => f.gefangen === 0 && ziele.some((z) => trifft(f, z)));
}

/**
 * Rastet dieses Gatter gerade ein? Immer dann, wenn alle Figuren dahinter sind: Danach kann niemand mehr
 * jemanden aussperren, indem er umkehrt und das Futter von der Platte frisst. Steht das Gatter im Level
 * unter `rastet`, genügt schon eine Figur, die mit der Mitte hindurch ist.
 */
export function rastetEin(welt: Welt, g: Gatter): boolean {
  if (g.rastet || g.offen === 0) return false;
  const tor = welt.gatterRechteck(g, 0);
  const durch = welt.figuren.filter((f) => mitteX(f) > tor.x + tor.b / 2);
  return durch.length === welt.figuren.length || (welt.level.rastet?.includes(g.ziffer) === true && durch.some((f) => trifft(f, tor)));
}

/** Vor hohlen Brettern wartet Brownie, bis Muffins Markierungen leuchten. Liefert, ob sie bei diesem Tempo stehen bleibt. */
export function wartetAufBlick(welt: Welt, f: Figurkoerper, dx: number): boolean {
  if (f.wer !== 'brownie' || welt.sondiert > 0) return false;
  return (welt.level.blickNoetig ?? []).some((spalte) => mitteX(f) <= spalte * KACHEL && mitteX(f) + dx > spalte * KACHEL);
}
