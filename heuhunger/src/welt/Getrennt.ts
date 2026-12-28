import type { Gatter } from './Dinge';
import type { Figurkoerper } from './Figurkoerper';
import { KACHEL, mitteX, trifft } from './geometrie';
import type { Welt } from './Welt';

/** Regeln für Level, in denen beide im selben Level getrennte Wege gehen und nie zueinander kommen. */

/** Jede Figur ist bei einem Ziel, egal bei welchem. */
export function alleAmZiel(welt: Welt): boolean {
  const { ziele, figuren } = welt;
  return ziele.length > 0 && figuren.every((f) => f.gefangen === 0 && ziele.some((z) => trifft(f, z)));
}

/** Rastet dieses Gatter gerade ein? Das tut es, sobald eine Figur mit der Mitte hindurch ist: So wird niemand ausgesperrt. */
export function rastetEin(welt: Welt, g: Gatter): boolean {
  if (g.rastet || g.offen === 0 || !welt.level.rastet?.includes(g.ziffer)) return false;
  const tor = welt.gatterRechteck(g, 0);
  return welt.figuren.some((f) => trifft(f, tor) && mitteX(f) > tor.x + tor.b / 2);
}

/** Vor hohlen Brettern wartet Brownie, bis Muffins Markierungen leuchten. Liefert, ob sie bei diesem Tempo stehen bleibt. */
export function wartetAufBlick(welt: Welt, f: Figurkoerper, dx: number): boolean {
  if (f.wer !== 'brownie' || welt.sondiert > 0) return false;
  return (welt.level.blickNoetig ?? []).some((spalte) => mitteX(f) <= spalte * KACHEL && mitteX(f) + dx > spalte * KACHEL);
}
