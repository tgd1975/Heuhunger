import type { Wer } from '../../../gemeinsam/figuren/wer';
import { garten } from './garten';
import { keller } from './keller';
import { kueche } from './kueche';
import type { Raum } from './typen';
import { vorzimmer } from './vorzimmer';

export type Raeume = Record<string, Raum>;

/** Das Verzeichnis: ein Raum je Zeile, mit „wer“, wenn er nur für eine Figur ist. */
const VERZEICHNIS: { raum: Raum; wer?: Wer }[] = [
  { raum: kueche },
  { raum: vorzimmer },
  { raum: keller, wer: 'muffin' },
  { raum: garten },
];

export function raeumeFuer(wer: Wer): Raeume {
  return Object.fromEntries(VERZEICHNIS.filter((e) => !e.wer || e.wer === wer).map((e) => [e.raum.id, e.raum]));
}
