import garten from '../../daten/garten.json';
import daten from '../../daten/welten.json';
import { reihenfolge } from '../leveldaten';
import { imModus, istZugaenglich } from '../zugang';

export interface Station {
  id: string;
  x: number;
  y: number;
  /** Das Gartentürl führt aus dem Garten zurück auf die Heuspur. */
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
    const orteDerWelt = reihenfolge.geschichte.filter((id) => id.startsWith(`${w.nr}-`));
    // Jede Welt endet bei ihrem eigenen Garten.
    orteDerWelt.push(...garten.level.filter((l) => orteDerWelt.includes(l.nach)).map((l) => l.id));
    const ids = orteDerWelt.map(imModus);
    const orte = PLAETZE[ids.length] ?? PLAETZE['5'];
    ids.forEach((id, n) => {
      const [dx, dy] = orte[Math.min(n, orte.length - 1)];
      stationen.push({ id, x: x + dx, y: feld.y + dy, frei: istZugaenglich(id) });
    });
    return { welt: w.welt, text: w.text, x, b: feld.b, frei: ids.some(istZugaenglich) };
  });
  return { stationen, felder };
}

/** Der Garten: links das Türl zurück, dann die Beete. */
export function gartenkarte(): { stationen: Station[]; felder: Feld[] } {
  const ansicht = daten.garten;
  const stationen = [TOR, ...reihenfolge.garten].map((id, i): Station => {
    const [x, y] = ansicht.plaetze[i];
    return { id, x: feld.x + x, y: feld.y + y, tor: id === TOR, frei: id === TOR || istZugaenglich(id) };
  });
  const b = daten.welten.length * (feld.b + feld.luecke) - feld.luecke;
  return { stationen, felder: [{ welt: ansicht.welt, text: ansicht.text, x: feld.x, b, frei: true }] };
}
