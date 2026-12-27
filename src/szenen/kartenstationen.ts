import daten from '../../daten/welten.json';
import { reihenfolge } from '../leveldaten';
import { istGartenFrei, istLevelFrei } from '../spielstand';

export interface Station {
  id: string;
  x: number;
  y: number;
  /** Das Gartentürl führt zwischen Welten und Garten hin und her. */
  tor?: boolean;
  frei: boolean;
}

export interface Feld {
  welt: string;
  text: string;
  x: number;
  b: number;
  frei: boolean;
}

export const TOR = 'tor';
const { feld, plaetze } = daten;
const PLAETZE = plaetze as unknown as Record<string, [number, number][]>;

/** Stationen und Bildfelder der vier Welten. */
export function weltkarte(): { stationen: Station[]; felder: Feld[] } {
  const stationen: Station[] = [];
  const felder = daten.welten.map((w, i): Feld => {
    const x = feld.x + i * (feld.b + feld.luecke);
    const ids = reihenfolge.geschichte.filter((id) => id.startsWith(`${w.nr}-`));
    if (i === daten.welten.length - 1) ids.push(TOR);
    const orte = PLAETZE[ids.length] ?? PLAETZE['5'];
    ids.forEach((id, n) => {
      const [dx, dy] = orte[Math.min(n, orte.length - 1)];
      const tor = id === TOR;
      stationen.push({ id, x: x + dx, y: feld.y + dy, tor, frei: tor ? istGartenFrei() : istLevelFrei(id) });
    });
    return { welt: w.welt, text: w.text, x, b: feld.b, frei: ids.some((id) => id !== TOR && istLevelFrei(id)) };
  });
  return { stationen, felder };
}

/** Der Garten: links das Türl zurück, dann die drei Beete. */
export function gartenkarte(): { stationen: Station[]; felder: Feld[] } {
  const { garten } = daten;
  const stationen = [TOR, ...reihenfolge.garten].map((id, i): Station => {
    const [x, y] = garten.plaetze[i];
    return { id, x: feld.x + x, y: feld.y + y, tor: id === TOR, frei: id === TOR || istLevelFrei(id) };
  });
  const b = daten.welten.length * (feld.b + feld.luecke) - feld.luecke;
  return { stationen, felder: [{ welt: garten.welt, text: garten.text, x: feld.x, b, frei: true }] };
}
