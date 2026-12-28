import type { Geraet } from '../../gemeinsam/eingabe/Quelle';
import belegung from '../daten/belegung.json';
import { texte } from './texte';
import type { Spielart, Wer } from './welt/typen';

const T = texte.steuerung;
/** In der Reihenfolge der Legende */
const TATEN = ['laufen', 'springen', 'tun', 'heben'] as const;

export interface Zeile {
  tat: (typeof TATEN)[number];
  name: string;
  /** Eine Belegung, zu zweit an der Tastatur zwei: links und rechts */
  tasten: string[];
  wozu: string;
}

/** Was vor dem ersten Tag erklärt wird: für das Gerät, das gerade benutzt wird, die Figuren, die mitspielen, und die Spielart. */
export function steuerungszeilen(wer: Wer[], geraet: Geraet, art?: Spielart): Zeile[] {
  const zuZweit = wer.length > 1;
  const { allein, zuZweit: beide } = belegung.legende;
  return TATEN.map((tat, i) => {
    // Zu zweit gilt das Allgemeine, miteinander heißt Werfen etwas anderes.
    const eigen: Partial<Record<string, string>> = art === 'miteinander' ? T.miteinander : zuZweit ? {} : T[wer[0]];
    const tasten = geraet !== 'tastatur' ? [belegung.namen[geraet][tat]] : zuZweit ? beide[i + 1].slice(1) : [allein[i][1]];
    return { tat, name: allein[i][0], tasten, wozu: eigen[tat] ?? T.wozu[tat] };
  });
}
