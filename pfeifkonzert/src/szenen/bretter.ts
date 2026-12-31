/**
 * Wo in der Figurenwahl welches Brett liegt und wie man mit Pfeiltasten und Steuerkreuz von einem zum anderen
 * kommt. Ohne Phaser, damit man es prüfen kann.
 */
import type { Richtung } from '../../../gemeinsam/oberflaeche/Auswahl';
import type { Wer } from '../welt/typen';

/** Unter den Figuren des Titelbilds: je ein Brett mit drei Zeilen. Die Ecken unten gehören den Knöpfen am Rand. */
export const KARTE = { y: 147, b: 126, h: 32, x: [33, 161] };
export const FIGUREN: Wer[] = ['muffin', 'brownie'];

export interface Brett {
  art: 'karte' | 'von_vorn' | 'alles' | 'mai';
  wer?: Wer;
  x: number;
  y: number;
  b: number;
  h: number;
  /** 0 links, 1 rechts, 0.5 in der Mitte */
  spalte: number;
  reihe: number;
}

/**
 * @param stand wer einen Spielstand hat, in der Reihenfolge von FIGUREN
 * @param durch mit wem man schon durch ist
 * @param mai ob es die Szene IM MAI gibt
 */
export function bretter(stand: boolean[], durch: Wer[], mai: boolean): Brett[] {
  const liste: Brett[] = [];
  FIGUREN.forEach((wer, i) => {
    liste.push({ art: 'karte', wer, x: KARTE.x[i], y: KARTE.y, b: KARTE.b, h: KARTE.h, spalte: i, reihe: 1 });
    if (stand[i]) liste.push({ art: 'von_vorn', wer, x: i ? 248 : 4, y: 134, b: 68, h: 14, spalte: i, reihe: 0 });
  });
  const mitte = (art: 'alles' | 'mai', y: number, b: number, reihe: number): void => {
    liste.push({ art, x: 160 - b / 2, y, b, h: 14, spalte: 0.5, reihe });
  };
  if (mai && durch.length === 2) mitte('mai', 118, 60, -1);
  // Auch wer nur noch „durch“ gemerkt hat, muss das loswerden können.
  if (stand.some(Boolean) || durch.length) mitte('alles', 134, 108, 0);
  return liste;
}

/** Seitwärts zum nächsten Brett der Reihe, hinauf und hinunter in die nächste Reihe, möglichst in der eigenen Spalte */
export function nachbar(liste: Brett[], nr: number, richtung: Richtung): number {
  const p = liste[nr];
  const seitwaerts = richtung === 'links' || richtung === 'rechts';
  const vor = richtung === 'rechts' || richtung === 'runter' ? 1 : -1;
  const kandidaten = liste
    .map((q, i) => ({ q, i }))
    .filter(({ q }) => (seitwaerts ? q.reihe === p.reihe && (q.spalte - p.spalte) * vor > 0 : (q.reihe - p.reihe) * vor > 0))
    .sort((a, b) => Math.abs(a.q.reihe - p.reihe) - Math.abs(b.q.reihe - p.reihe) || Math.abs(a.q.spalte - p.spalte) - Math.abs(b.q.spalte - p.spalte));
  return kandidaten[0]?.i ?? nr;
}
