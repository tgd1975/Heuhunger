import type { Ort, Zufall } from './typen';

export function abstand(a: Ort, b: Ort): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function klemme(wert: number, von: number, bis: number): number {
  return Math.min(bis, Math.max(von, wert));
}

/** Wert zwischen gemütlich (0) und knifflig (1). */
export function mische([leicht, schwer]: number[], schwierigkeit: number): number {
  return leicht + (schwer - leicht) * schwierigkeit;
}

export function zwischen(von: number, bis: number, zufall: Zufall): number {
  return von + (bis - von) * zufall();
}

export function eines<T>(liste: T[], zufall: Zufall): T {
  return liste[Math.floor(zufall() * liste.length)];
}

/** Liegt der Ort in der Ellipse um die Mitte? */
export function inEllipse(ort: Ort, mitte: Ort, b: number, h: number): boolean {
  return ((ort.x - mitte.x) / (b / 2)) ** 2 + ((ort.y - mitte.y) / (h / 2)) ** 2 <= 1;
}

/** Zerlegt eine Zeigerbewegung in kurze Schritte, damit nichts übersprungen wird. Der Anfang ist nicht dabei. */
export function* schritte(von: Ort, nach: Ort, weit = 2): Generator<Ort> {
  const n = Math.max(1, Math.ceil(abstand(von, nach) / weit));
  for (let i = 1; i <= n; i++) yield { x: von.x + ((nach.x - von.x) * i) / n, y: von.y + ((nach.y - von.y) * i) / n };
}
