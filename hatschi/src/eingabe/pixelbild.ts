import schrift from '../../../gemeinsam/daten/schrift.json';
import { textbreite } from '../../../gemeinsam/schrift/schrift';
import knoepfe from '../../daten/knoepfe.json';

const ZEICHEN = schrift.zeichen as Record<string, string[]>;
const BILDER = knoepfe.bilder as Record<string, string[]>;
const BREITE = 25;
const HOEHE = 18;

/** Malt Bild und Beschriftung eines Knopfs in sein kleines Canvas. */
export function maleKnopf(flaeche: HTMLCanvasElement, bild: string, text = ''): void {
  flaeche.width = BREITE;
  flaeche.height = HOEHE;
  const stift = flaeche.getContext('2d');
  if (!stift) return;
  stift.fillStyle = '#fffadc';
  const setze = (muster: string[], x: number, y: number): void =>
    muster.forEach((zeile, dy) => [...zeile].forEach((c, dx) => c === '#' && stift.fillRect(x + dx, y + dy, 1, 1)));
  const muster = BILDER[bild];
  setze(muster, Math.floor((BREITE - 12) / 2), text ? 0 : Math.floor((HOEHE - muster.length) / 2));
  let x = Math.floor((BREITE - textbreite(text)) / 2);
  for (const z of text) {
    setze(ZEICHEN[z], x, HOEHE - 7);
    x += ZEICHEN[z][0].length + 1;
  }
}
