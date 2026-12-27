import daten from '../../daten/figuren.json';

export type Pose =
  | 'stehen' | 'laufen' | 'kriechen' | 'schnuppern' | 'maennchen' | 'popcornen'
  | 'laufen2' | 'kriechen2' | 'springen' | 'fressen' | 'schreck' | 'rund';

/** Womit eine Pose ersetzt wird, solange ihr Bild fehlt. */
const ERSATZ: Partial<Record<Pose, Pose>> = {
  laufen2: 'stehen',
  kriechen2: 'kriechen',
  springen: 'popcornen',
  fressen: 'schnuppern',
  schreck: 'maennchen',
  rund: 'stehen',
};

export function posenbild(p: Pose): number {
  const nr = daten.posen.indexOf(p);
  return nr >= 0 ? nr : daten.posen.indexOf(ERSATZ[p] ?? 'stehen');
}
