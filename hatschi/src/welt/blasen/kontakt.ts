import type { Blase } from './Blase';
import type { Spielfigur } from '../Spielfigur';
import { WERTE } from '../werte';

const W = WERTE.blase;

/** Was die Berührung einer Figur mit einer Blase bewirkt. */
export type Beruehrung = 'nichts' | 'hupfen' | 'platzen' | 'schubsen';

/**
 * Von oben hüpft man mit gehaltener Sprungtaste weiter, ohne sie platzt die Blase.
 * Von unten und von der Seite platzt sie, wenn man sich auf sie zubewegt. Wer still steht, schiebt sie nur weg.
 */
export function beruehre(f: Spielfigur, b: Blase, willHupfen: boolean): Beruehrung {
  const nahX = Math.min(f.x + f.halb, Math.max(f.x - f.halb, b.x));
  const nahY = Math.min(f.y, Math.max(f.y - f.hoehe, b.y));
  const r = b.r - 0.5;
  if ((b.x - nahX) ** 2 + (b.y - nahY) ** 2 > r * r) return 'nichts';
  const schwelle = b.y + b.r * W.reitZone;
  const faellt = !f.amBoden && f.vy > 0;
  if (faellt && f.fussVorher <= schwelle) return willHupfen ? 'hupfen' : b.fliegt ? 'nichts' : 'platzen';
  if (b.fliegt) return 'nichts';
  // Beim Abstoßen und wenn eine Blase unter den Füßen aufsteigt, passiert nichts.
  if (f.y <= schwelle) return 'nichts';
  const hin = Math.sign(b.x - f.x) === Math.sign(f.vx) && Math.abs(f.vx) > W.stupsAb;
  const hinauf = f.vy < 0 && b.y < f.mitteY;
  return hin || hinauf || faellt ? 'platzen' : 'schubsen';
}

/** Fängt eine fliegende Blase etwas mit dieser Mitte? */
export function trifft(b: Blase, x: number, y: number, halb: number): boolean {
  return Math.hypot(b.x - x, b.y - y) < b.r + halb * 0.8;
}
