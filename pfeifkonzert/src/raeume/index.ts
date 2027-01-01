import type { Wer } from '../../../gemeinsam/figuren/wer';
import { dachboden } from './dachboden';
import { garten } from './garten';
import { keller } from './keller';
import { kellerBrownie } from './keller-brownie';
import { kueche } from './kueche';
import { maiRaum } from './mai';
import { bilder, feierabend, mitLetztemStab, mitSchluss } from './schluss';
import { stiege } from './stiege';
import type { Raum } from './typen';
import { mitStabImMaul } from './treffen';
import { vorzimmer } from './vorzimmer';

export type Raeume = Record<string, Raum>;

/** Das Verzeichnis: ein Raum je Zeile, mit „wer“, wenn er nur für eine Figur ist. */
const VERZEICHNIS: { raum: Raum; wer?: Wer }[] = [
  { raum: mitStabImMaul(kueche) },
  { raum: mitSchluss(mitStabImMaul(vorzimmer)) },
  { raum: mitStabImMaul(keller), wer: 'muffin' },
  { raum: mitStabImMaul(kellerBrownie), wer: 'brownie' },
  { raum: mitLetztemStab(stiege) },
  { raum: mitStabImMaul(garten) },
  { raum: dachboden },
  // Am Schluss: die stummen Bilder, der Feierabend danach und IM MAI
  ...bilder.map((raum) => ({ raum })),
  { raum: feierabend },
  { raum: maiRaum },
];

export function raeumeFuer(wer: Wer): Raeume {
  return Object.fromEntries(VERZEICHNIS.filter((e) => !e.wer || e.wer === wer).map((e) => [e.raum.id, e.raum]));
}
