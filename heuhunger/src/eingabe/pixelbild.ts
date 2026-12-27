import schrift from '../../../gemeinsam/daten/schrift.json';
import knoepfe from '../../daten/knoepfe.json';
import atlas from '../../../public/grafik/dinge.json';
import { GRAFIK } from '../../../gemeinsam/grafik/pfad';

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
  const muster = BILDER[bild] ?? [];
  const oben = text ? 0 : Math.floor((HOEHE - muster.length) / 2);
  setze(stift, muster, Math.floor((BREITE - 12) / 2), oben);
  schreibe(stift, text, BREITE, HOEHE);
}

const KOPF_BREITE = 34;
const KOPF_HOEHE = 25;
const bogen = new Image();

/** Kopf und Name einer Figur. Mit Pfeil ist es der Knopf, mit dem man sie übernimmt. */
export function maleKopfknopf(flaeche: HTMLCanvasElement, kopf: string, name: string, pfeil = true): void {
  if (!bogen.src) bogen.src = `${GRAFIK}dinge.png`;
  flaeche.width = KOPF_BREITE;
  flaeche.height = KOPF_HOEHE;
  const stift = flaeche.getContext('2d');
  if (!stift) return;
  stift.fillStyle = '#fffadc';
  if (pfeil) setze(stift, BILDER.zu, 2, 5);
  schreibe(stift, name, KOPF_BREITE, KOPF_HOEHE);
  const { x, y, w, h } = (atlas.frames as Record<string, { frame: { x: number; y: number; w: number; h: number } }>)[kopf].frame;
  const male = (): void => stift.drawImage(bogen, x, y, w, h, pfeil ? 9 : 7, 0, w, h);
  if (bogen.complete) male();
  else bogen.addEventListener('load', male, { once: true });
}

/** Schreibt mittig an den unteren Rand. */
function schreibe(stift: CanvasRenderingContext2D, text: string, breite: number, hoehe: number): void {
  const b = [...text].reduce((summe, z) => summe + ZEICHEN[z][0].length + 1, -1);
  let x = Math.floor((breite - b) / 2);
  for (const z of text) {
    setze(stift, ZEICHEN[z], x, hoehe - 7);
    x += ZEICHEN[z][0].length + 1;
  }
}

function setze(stift: CanvasRenderingContext2D, muster: string[], x: number, y: number): void {
  muster.forEach((zeile, dy) => [...zeile].forEach((c, dx) => c === '#' && stift.fillRect(x + dx, y + dy, 1, 1)));
}
