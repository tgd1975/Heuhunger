import { KACHEL, mitteX } from '../../src/welt/geometrie';
import type { Welt } from '../../src/welt/Welt';
import type { Ratgeber } from './typen';
import { gurkenrennen, hausTreffen, zweiPlatten } from './welt2';
import { parkett, rutsche, saugroboter } from './welt3';
import { dreiGaenge, heusack, kistenturm, ueberschwemmung } from './welt4';

/** Ein Ort in einem Abschnitt des Levels. Hierher kommt man erst, wenn diese bleibenden Schalter an sind. */
export interface Ort {
  x: number;
  /** Zeile der Füße. */
  y: number;
  an: string;
  /** In die engen Gänge passt nur Muffin. */
  nurMuffin?: boolean;
}

const ort = (x: number, y = 9, an = ''): Ort => ({ x, y, an });

interface Rat {
  rat: Ratgeber;
  orte: Ort[];
  /** Was in einer gestellten Lage immer gilt, weil sie sonst im Spiel nicht vorkommt. */
  richte?: (w: Welt) => void;
}

/**
 * 2-2: Durch Gatter 3 kommt man nur, wenn der ganze Kohlrabi auf der Platte liegt. Wegnehmen kann ihn dort nur,
 * wer davor steht. Ist eine Figur schon durch und die andere noch vor Gatter 2, liegt er also noch da.
 */
const kohlrabiLiegtNoch = (w: Welt): void => {
  const x = w.figuren.map((f) => mitteX(f) / KACHEL);
  if (Math.max(...x) < 56 || Math.min(...x) > 37) return;
  const k = w.brocken.find((b) => b.x > 40 * KACHEL)!;
  Object.assign(k, { haengt: false, stufe: 0, x: 51 * KACHEL + 1, y: 9 * KACHEL - 14 });
};

/**
 * 4-4: Auf den Klotz kommt anfangs niemand allein. Wer darüber hinaus ist, war also mit der anderen Figur
 * hinter Gatter 1, und das ist seither eingerastet. Ist jemand über dem Wasser, schwimmt das Boot dort.
 */
const klotzUndBoot = (w: Welt): void => {
  const weit = Math.max(...w.figuren.map((f) => mitteX(f) / KACHEL));
  if (weit > 42) Object.assign(w.gatter[0], { offen: 1, rastet: true });
  if (weit > 78) Object.assign(w.brocken.find((b) => b.art === 'paprika')!, { haengt: false, stufe: 1, x: 70 * KACHEL, y: 9 * KACHEL });
};

/** Je Level: wer Rat weiß und in jedem Abschnitt mindestens ein Ort. */
export const RATGEBER: Record<string, Rat> = {
  '2-1': { rat: hausTreffen, orte: [ort(4), ort(21), ort(34), ort(45), ort(58)] },
  '2-2': { rat: zweiPlatten, orte: [4, 18, 24, 33, 40, 51, 57].map((x) => ort(x)), richte: kohlrabiLiegtNoch },
  '2-3': { rat: gurkenrennen, orte: [ort(4), ort(22), ort(32, 9, 't'), ort(59, 9, 't'), ort(72, 9, 't')] },
  '3-1': { rat: parkett, orte: [4, 26, 38, 61, 76, 85, 93].map((x) => ort(x)) },
  '3-2': { rat: rutsche, orte: [ort(4), ort(22), ort(33, 4), ort(46), ort(53), ort(64)] },
  '3-3': { rat: saugroboter, orte: [ort(2), ort(8, 7), ort(14), ort(38), ort(53), ort(58, 9, 'D'), ort(72, 9, 'D')] },
  '4-1': { rat: ueberschwemmung, orte: [ort(4), ort(11), ort(35), ort(42, 9, 'h'), ort(59, 9, 'h'), ort(64, 9, 'ht'), ort(77, 9, 'ht'), ort(90, 9, 'ht')] },
  '4-2': { rat: kistenturm, orte: [ort(5, 22), ort(11, 19), ort(16, 22), ort(29, 22), ort(15, 17), ort(25, 16), ort(28, 13), ort(20, 11), ort(20, 7), ort(28, 5)] },
  '4-3': { rat: dreiGaenge, orte: [ort(5), ort(15, 7), ort(12, 3), { ...ort(23.4, 5), nurMuffin: true }, { ...ort(30), nurMuffin: true }, ort(38, 9, 'r'), ort(72, 9, 'r'), ort(90, 9, 'r')] },
  '4-4': { rat: heusack, orte: [ort(5), ort(22), ort(30), ort(38), ort(46, 4), ort(55), ort(80), ort(85, 9, 'h'), ort(100, 9, 'h')], richte: klotzUndBoot },
};
